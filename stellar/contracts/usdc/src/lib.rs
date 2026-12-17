#![no_std]
//! Test USDC for the Air Deposits testnet: a minimal SEP-41 style token with an open faucet.
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env, String};

const DAY: u32 = 17_280;
const BUMP: u32 = 120 * DAY;
const FAUCET_MAX: i128 = 10_000_0000000; // 10,000 USDC at 7 decimals

#[contracttype]
enum Key {
    Balance(Address),
}

fn bal(e: &Env, a: &Address) -> i128 {
    let k = Key::Balance(a.clone());
    match e.storage().persistent().get::<_, i128>(&k) {
        Some(v) => {
            e.storage().persistent().extend_ttl(&k, BUMP, BUMP);
            v
        }
        None => 0,
    }
}
fn set_bal(e: &Env, a: &Address, v: i128) {
    let k = Key::Balance(a.clone());
    e.storage().persistent().set(&k, &v);
    e.storage().persistent().extend_ttl(&k, BUMP, BUMP);
}

#[contract]
pub struct TestUsdc;

#[contractimpl]
impl TestUsdc {
    /// Anyone can mint up to 10,000 test USDC per call. Testnet only.
    pub fn mint(e: Env, to: Address, amount: i128) {
        assert!(amount > 0 && amount <= FAUCET_MAX, "faucet limit");
        set_bal(&e, &to, bal(&e, &to) + amount);
        e.storage().instance().extend_ttl(BUMP, BUMP);
        e.events().publish((symbol_short!("mint"), to), amount);
    }

    pub fn transfer(e: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();
        assert!(amount >= 0, "negative amount");
        let fb = bal(&e, &from);
        assert!(fb >= amount, "insufficient balance");
        set_bal(&e, &from, fb - amount);
        set_bal(&e, &to, bal(&e, &to) + amount);
        e.events().publish((symbol_short!("transfer"), from, to), amount);
    }

    pub fn balance(e: Env, id: Address) -> i128 {
        bal(&e, &id)
    }
    pub fn decimals(_e: Env) -> u32 {
        7
    }
    pub fn name(e: Env) -> String {
        String::from_str(&e, "Air Deposits Test USDC")
    }
    pub fn symbol(e: Env) -> String {
        String::from_str(&e, "USDC")
    }
}
