#![no_std]
//! Air Deposits vault on Soroban.
//! Users deposit test USDC into a bank CD product. Each deposit is recorded as a position
//! (the onchain receipt). At maturity the owner redeems principal plus fixed interest.
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, panic_with_error, symbol_short, vec, Address, Env, IntoVal, String, Symbol, Vec};

const DAY: u32 = 17_280;
const BUMP: u32 = 120 * DAY;
const YEAR: i128 = 365 * 86_400;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Err {
    AlreadyInit = 1,
    NoProduct = 2,
    Inactive = 3,
    BelowMin = 4,
    NoPosition = 5,
    NotOwner = 6,
    Closed = 7,
    NotMatured = 8,
    AlreadyMatured = 9,
}

#[contracttype]
#[derive(Clone)]
pub struct Product {
    pub id: u32,
    pub bank: String,
    pub apy_bps: u32,
    pub term_secs: u64,
    pub min_amount: i128,
    pub active: bool,
}

#[contracttype]
#[derive(Clone)]
pub struct Position {
    pub id: u64,
    pub owner: Address,
    pub product_id: u32,
    pub bank: String,
    pub principal: i128,
    pub apy_bps: u32,
    pub start: u64,
    pub maturity: u64,
    pub closed: bool,
}

#[contracttype]
enum Key {
    Admin,
    Token,
    Products,
    NextId,
    Pos(u64),
    Owned(Address),
}

fn bump_instance(e: &Env) {
    e.storage().instance().extend_ttl(BUMP, BUMP);
}
fn token(e: &Env) -> Address {
    e.storage().instance().get(&Key::Token).unwrap()
}
fn pay(e: &Env, from: &Address, to: &Address, amount: i128) {
    let args = vec![e, from.into_val(e), to.into_val(e), amount.into_val(e)];
    e.invoke_contract::<()>(&token(e), &Symbol::new(e, "transfer"), args);
}
fn get_pos(e: &Env, id: u64) -> Position {
    let k = Key::Pos(id);
    let p: Position = e.storage().persistent().get(&k).unwrap_or_else(|| panic_with_error!(e, Err::NoPosition));
    e.storage().persistent().extend_ttl(&k, BUMP, BUMP);
    p
}
fn put_pos(e: &Env, p: &Position) {
    let k = Key::Pos(p.id);
    e.storage().persistent().set(&k, p);
    e.storage().persistent().extend_ttl(&k, BUMP, BUMP);
}
fn owned(e: &Env, a: &Address) -> Vec<u64> {
    let k = Key::Owned(a.clone());
    let v = e.storage().persistent().get(&k).unwrap_or(Vec::new(e));
    if e.storage().persistent().has(&k) {
        e.storage().persistent().extend_ttl(&k, BUMP, BUMP);
    }
    v
}
fn owned_pos(e: &Env, id: u64, who: &Address) -> Position {
    who.require_auth();
    let p = get_pos(e, id);
    if &p.owner != who {
        panic_with_error!(e, Err::NotOwner);
    }
    if p.closed {
        panic_with_error!(e, Err::Closed);
    }
    p
}

pub fn interest(p: &Position) -> i128 {
    p.principal * (p.apy_bps as i128) * ((p.maturity - p.start) as i128) / (10_000 * YEAR)
}

#[contract]
pub struct Vault;

#[contractimpl]
impl Vault {
    pub fn init(e: Env, admin: Address, token: Address) {
        if e.storage().instance().has(&Key::Admin) {
            panic_with_error!(&e, Err::AlreadyInit);
        }
        e.storage().instance().set(&Key::Admin, &admin);
        e.storage().instance().set(&Key::Token, &token);
        e.storage().instance().set(&Key::Products, &Vec::<Product>::new(&e));
        e.storage().instance().set(&Key::NextId, &1u64);
        bump_instance(&e);
    }

    pub fn add_product(e: Env, bank: String, apy_bps: u32, term_secs: u64, min_amount: i128) -> u32 {
        let admin: Address = e.storage().instance().get(&Key::Admin).unwrap();
        admin.require_auth();
        let mut ps: Vec<Product> = e.storage().instance().get(&Key::Products).unwrap();
        let id = ps.len();
        ps.push_back(Product { id, bank, apy_bps, term_secs, min_amount, active: true });
        e.storage().instance().set(&Key::Products, &ps);
        bump_instance(&e);
        id
    }

    pub fn products(e: Env) -> Vec<Product> {
        e.storage().instance().get(&Key::Products).unwrap()
    }
    pub fn token(e: Env) -> Address {
        token(&e)
    }

    pub fn deposit(e: Env, user: Address, product_id: u32, amount: i128) -> u64 {
        user.require_auth();
        let ps: Vec<Product> = e.storage().instance().get(&Key::Products).unwrap();
        let pr = ps.get(product_id).unwrap_or_else(|| panic_with_error!(&e, Err::NoProduct));
        if !pr.active {
            panic_with_error!(&e, Err::Inactive);
        }
        if amount < pr.min_amount {
            panic_with_error!(&e, Err::BelowMin);
        }
        pay(&e, &user, &e.current_contract_address(), amount);
        let id: u64 = e.storage().instance().get(&Key::NextId).unwrap();
        e.storage().instance().set(&Key::NextId, &(id + 1));
        let now = e.ledger().timestamp();
        let p = Position { id, owner: user.clone(), product_id, bank: pr.bank, principal: amount, apy_bps: pr.apy_bps, start: now, maturity: now + pr.term_secs, closed: false };
        put_pos(&e, &p);
        let mut o = owned(&e, &user);
        o.push_back(id);
        let k = Key::Owned(user.clone());
        e.storage().persistent().set(&k, &o);
        e.storage().persistent().extend_ttl(&k, BUMP, BUMP);
        bump_instance(&e);
        e.events().publish((symbol_short!("deposit"), user), (id, product_id, amount));
        id
    }

    /// Principal plus interest, after maturity.
    pub fn redeem(e: Env, user: Address, id: u64) -> i128 {
        let mut p = owned_pos(&e, id, &user);
        if e.ledger().timestamp() < p.maturity {
            panic_with_error!(&e, Err::NotMatured);
        }
        let out = p.principal + interest(&p);
        p.closed = true;
        put_pos(&e, &p);
        pay(&e, &e.current_contract_address(), &user, out);
        bump_instance(&e);
        e.events().publish((symbol_short!("redeem"), user), (id, out));
        out
    }

    /// Before maturity: principal back, interest forfeited.
    pub fn break_early(e: Env, user: Address, id: u64) -> i128 {
        let mut p = owned_pos(&e, id, &user);
        if e.ledger().timestamp() >= p.maturity {
            panic_with_error!(&e, Err::AlreadyMatured);
        }
        p.closed = true;
        put_pos(&e, &p);
        pay(&e, &e.current_contract_address(), &user, p.principal);
        bump_instance(&e);
        e.events().publish((symbol_short!("break"), user), (id, p.principal));
        p.principal
    }

    /// Testnet only: move a position's dates back so it matures now. Interest is unchanged.
    pub fn simulate_maturity(e: Env, user: Address, id: u64) {
        let mut p = owned_pos(&e, id, &user);
        let now = e.ledger().timestamp();
        if p.maturity > now {
            let shift = p.maturity - now;
            p.start -= shift;
            p.maturity = now;
            put_pos(&e, &p);
        }
    }

    pub fn positions(e: Env, user: Address) -> Vec<Position> {
        let mut out = Vec::new(&e);
        for id in owned(&e, &user).iter() {
            out.push_back(get_pos(&e, id));
        }
        out
    }
}

#[cfg(test)]
mod test;
