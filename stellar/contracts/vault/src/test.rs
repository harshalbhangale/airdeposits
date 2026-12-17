extern crate std;
use super::*;
use soroban_sdk::testutils::{Address as _, Ledger};

mod usdc {
    soroban_sdk::contractimport!(file = "../../target/wasm32v1-none/release/ad_usdc.wasm");
}

#[test]
fn full_flow() {
    let e = Env::default();
    e.mock_all_auths();
    e.ledger().set_timestamp(1_765_000_000);
    let admin = Address::generate(&e);
    let user = Address::generate(&e);
    let tok = e.register(usdc::WASM, ());
    let t = usdc::Client::new(&e, &tok);
    let v = e.register(Vault, ());
    let vc = VaultClient::new(&e, &v);
    vc.init(&admin, &tok);
    let pid = vc.add_product(&String::from_str(&e, "FV Bank"), &510, &(365 * 86_400), &10_0000000);
    t.mint(&user, &10_000_0000000);
    t.mint(&v, &10_000_0000000);
    let id = vc.deposit(&user, &pid, &2_500_0000000);
    assert_eq!(t.balance(&user), 7_500_0000000);
    assert!(vc.try_redeem(&user, &id).is_err());
    vc.simulate_maturity(&user, &id);
    let out = vc.redeem(&user, &id);
    assert_eq!(out, 2_627_5000000);
    assert_eq!(t.balance(&user), 10_127_5000000);
    assert!(vc.positions(&user).get(0).unwrap().closed);
    let id2 = vc.deposit(&user, &pid, &1_000_0000000);
    assert_eq!(vc.break_early(&user, &id2), 1_000_0000000);
    assert!(vc.try_deposit(&user, &pid, &1).is_err());
}
