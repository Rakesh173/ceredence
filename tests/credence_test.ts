import { Clarinet, Tx, Chain, Account, types } from "https://deno.land/x/clarinet@v1.0.0/index.ts";

Clarinet.test({
  name: "Credence Contract - Initialize and Basic Functions",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get("deployer")!;
    const employee1 = accounts.get("wallet_1")!;
    const employee2 = accounts.get("wallet_2")!;

    // Test contract initialization
    let block = chain.mineBlock([
      Tx.contractCall("credence", "initialize", [], deployer.address)
    ]);
    block.receipts[0].result.expectOk().expectBool(true);

    // Test initial PROM points (should be 0)
    let promPoints = chain.callReadOnlyFn("credence", "get-prom-points", [
      types.principal(employee1.address)
    ], employee1.address);
    promPoints.result.expectOk().expectUint(0);
  }
});

Clarinet.test({
  name: "Credence Contract - Create Promise",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get("deployer")!;
    const employee1 = accounts.get("wallet_1")!;

    // Initialize contract
    chain.mineBlock([
      Tx.contractCall("credence", "initialize", [], deployer.address)
    ]);

    // Create a promise
    let block = chain.mineBlock([
      Tx.contractCall("credence", "create-promise", [
        types.utf8("Complete React tutorial"),
        types.utf8("Technical"),
        types.uint(1640995200) // Unix timestamp for deadline
      ], employee1.address)
    ]);

    block.receipts[0].result.expectOk().expectUint(1);

    // Verify promise was created
    let promise = chain.callReadOnlyFn("credence", "get-promise", [
      types.uint(1)
    ], employee1.address);
    
    let promiseData = promise.result.expectOk().expectSome();
    promiseData.expectTuple({
      title: types.utf8("Complete React tutorial"),
      category: types.utf8("Technical"),
      deadline: types.uint(1640995200),
      creator: types.principal(employee1.address),
      status: types.utf8("active")
    });

    // Verify PROM points haven't changed (should still be 0)
    let promPoints = chain.callReadOnlyFn("credence", "get-prom-points", [
      types.principal(employee1.address)
    ], employee1.address);
    promPoints.result.expectOk().expectUint(0);
  }
});

Clarinet.test({
  name: "Credence Contract - Fulfill Promise",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get("deployer")!;
    const employee1 = accounts.get("wallet_1")!;

    // Initialize contract
    chain.mineBlock([
      Tx.contractCall("credence", "initialize", [], deployer.address)
    ]);

    // Create a promise
    chain.mineBlock([
      Tx.contractCall("credence", "create-promise", [
        types.utf8("Complete React tutorial"),
        types.utf8("Technical"),
        types.uint(1640995200)
      ], employee1.address)
    ]);

    // Fulfill the promise
    let block = chain.mineBlock([
      Tx.contractCall("credence", "fulfill-promise", [
        types.uint(1)
      ], employee1.address)
    ]);

    block.receipts[0].result.expectOk().expectUint(1);

    // Verify PROM points increased by 10
    let promPoints = chain.callReadOnlyFn("credence", "get-prom-points", [
      types.principal(employee1.address)
    ], employee1.address);
    promPoints.result.expectOk().expectUint(10);

    // Verify promise status changed to fulfilled
    let promise = chain.callReadOnlyFn("credence", "get-promise", [
      types.uint(1)
    ], employee1.address);
    
    let promiseData = promise.result.expectOk().expectSome();
    promiseData.expectTuple({
      title: types.utf8("Complete React tutorial"),
      category: types.utf8("Technical"),
      deadline: types.uint(1640995200),
      creator: types.principal(employee1.address),
      status: types.utf8("fulfilled")
    });
  }
});

Clarinet.test({
  name: "Credence Contract - Break Promise",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get("deployer")!;
    const employee1 = accounts.get("wallet_1")!;

    // Initialize contract
    chain.mineBlock([
      Tx.contractCall("credence", "initialize", [], deployer.address)
    ]);

    // Create a promise
    chain.mineBlock([
      Tx.contractCall("credence", "create-promise", [
        types.utf8("Complete React tutorial"),
        types.utf8("Technical"),
        types.uint(1640995200)
      ], employee1.address)
    ]);

    // Break the promise
    let block = chain.mineBlock([
      Tx.contractCall("credence", "break-promise", [
        types.uint(1)
      ], employee1.address)
    ]);

    block.receipts[0].result.expectOk().expectUint(1);

    // Verify PROM points decreased by 5 (but not below 0)
    let promPoints = chain.callReadOnlyFn("credence", "get-prom-points", [
      types.principal(employee1.address)
    ], employee1.address);
    promPoints.result.expectOk().expectUint(0); // Should be 0, not -5

    // Verify promise status changed to broken
    let promise = chain.callReadOnlyFn("credence", "get-promise", [
      types.uint(1)
    ], employee1.address);
    
    let promiseData = promise.result.expectOk().expectSome();
    promiseData.expectTuple({
      title: types.utf8("Complete React tutorial"),
      category: types.utf8("Technical"),
      deadline: types.uint(1640995200),
      creator: types.principal(employee1.address),
      status: types.utf8("broken")
    });
  }
});

Clarinet.test({
  name: "Credence Contract - Authorization Tests",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get("deployer")!;
    const employee1 = accounts.get("wallet_1")!;
    const employee2 = accounts.get("wallet_2")!;

    // Initialize contract
    chain.mineBlock([
      Tx.contractCall("credence", "initialize", [], deployer.address)
    ]);

    // Employee1 creates a promise
    chain.mineBlock([
      Tx.contractCall("credence", "create-promise", [
        types.utf8("Complete React tutorial"),
        types.utf8("Technical"),
        types.uint(1640995200)
      ], employee1.address)
    ]);

    // Employee2 tries to fulfill employee1's promise (should fail)
    let block = chain.mineBlock([
      Tx.contractCall("credence", "fulfill-promise", [
        types.uint(1)
      ], employee2.address)
    ]);

    block.receipts[0].result.expectErr().expectUint(103); // ERR-NOT-CREATOR

    // Employee2 tries to break employee1's promise (should fail)
    block = chain.mineBlock([
      Tx.contractCall("credence", "break-promise", [
        types.uint(1)
      ], employee2.address)
    ]);

    block.receipts[0].result.expectErr().expectUint(103); // ERR-NOT-CREATOR
  }
});

Clarinet.test({
  name: "Credence Contract - Multiple Promises and Points",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get("deployer")!;
    const employee1 = accounts.get("wallet_1")!;

    // Initialize contract
    chain.mineBlock([
      Tx.contractCall("credence", "initialize", [], deployer.address)
    ]);

    // Create multiple promises
    let block = chain.mineBlock([
      Tx.contractCall("credence", "create-promise", [
        types.utf8("Complete React tutorial"),
        types.utf8("Technical"),
        types.uint(1640995200)
      ], employee1.address),
      Tx.contractCall("credence", "create-promise", [
        types.utf8("Learn TypeScript"),
        types.utf8("Technical"),
        types.uint(1640995200)
      ], employee1.address),
      Tx.contractCall("credence", "create-promise", [
        types.utf8("Attend team meeting"),
        types.utf8("Non-Technical"),
        types.uint(1640995200)
      ], employee1.address)
    ]);

    // Verify all promises were created
    block.receipts[0].result.expectOk().expectUint(1);
    block.receipts[1].result.expectOk().expectUint(2);
    block.receipts[2].result.expectOk().expectUint(3);

    // Fulfill first two promises
    block = chain.mineBlock([
      Tx.contractCall("credence", "fulfill-promise", [
        types.uint(1)
      ], employee1.address),
      Tx.contractCall("credence", "fulfill-promise", [
        types.uint(2)
      ], employee1.address)
    ]);

    // Break the third promise
    block = chain.mineBlock([
      Tx.contractCall("credence", "break-promise", [
        types.uint(3)
      ], employee1.address)
    ]);

    // Verify final PROM points: +10 +10 -5 = 15
    let promPoints = chain.callReadOnlyFn("credence", "get-prom-points", [
      types.principal(employee1.address)
    ], employee1.address);
    promPoints.result.expectOk().expectUint(15);
  }
});
