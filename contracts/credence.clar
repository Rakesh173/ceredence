;; Credence Smart Contract
;; Implements soulbound NFT minting for promises and PROM points system

(impl-trait 'SP2PABAF9FTAJYNFZH93XENAJQFV0H7F8ZDMK0ED3.nft-trait.nft-trait)

;; Constants
(define-constant CONTRACT-OWNER tx-sender)
(define-constant ERR-NOT-AUTHORIZED (err u100))
(define-constant ERR-NOT-FOUND (err u101))
(define-constant ERR-INVALID-STATUS (err u102))
(define-constant ERR-NOT-CREATOR (err u103))
(define-constant ERR-ALREADY-FULFILLED (err u104))
(define-constant ERR-ALREADY-BROKEN (err u105))

;; Data Variables
(define-data-var last-token-id uint u0)
(define-data-var contract-uri (optional (string-utf8 256)) (some u"https://credence.app/metadata"))

;; Maps
(define-map PROM-POINTS principal uint)
(define-map PROMISE-METADATA uint 
  {
    title: (string-utf8 256),
    category: (string-utf8 50),
    deadline: uint,
    creator: principal,
    status: (string-utf8 20)
  }
)

;; NFT Trait Implementation
(define-non-fungible-token promise-nft uint)

;; Get last token ID
(define-read-only (get-last-token-id)
  (var-get last-token-id)
)

;; Get contract URI
(define-read-only (get-contract-uri)
  (var-get contract-uri)
)

;; Get token URI (returns promise metadata as JSON-like string)
(define-read-only (get-token-uri (token-id uint))
  (ok (some u"https://credence.app/promise/"))
)

;; Get owner of a token
(define-read-only (get-owner (token-id uint))
  (ok (some tx-sender))
)

;; Get total supply
(define-read-only (get-total-supply)
  (ok (var-get last-token-id))
)

;; Get token supply for owner (always 1 for soulbound NFTs)
(define-read-only (get-token-supply-for-owner (owner principal))
  (ok u1)
)

;; Transfer function (disabled for soulbound NFTs)
(define-public (transfer (token-id uint) (sender principal) (recipient principal))
  (err ERR-NOT-AUTHORIZED)
)

;; Mint function (internal)
(define-private (mint-promise-nft (to principal) (promise-id uint) (title (string-utf8 256)) (category (string-utf8 50)) (deadline uint) (creator principal))
  (begin
    (try! (nft-mint? promise-nft promise-id to))
    (map-set PROMISE-METADATA promise-id {
      title: title,
      category: category,
      deadline: deadline,
      creator: creator,
      status: u"active"
    })
    (ok promise-id)
  )
)

;; Create a new promise (mints NFT)
(define-public (create-promise (title (string-utf8 256)) (category (string-utf8 50)) (deadline uint))
  (let (
    (promise-id (+ (var-get last-token-id) u1))
    (creator tx-sender)
  )
    (begin
      (var-set last-token-id promise-id)
      (try! (mint-promise-nft creator promise-id title category deadline creator))
      (ok promise-id)
    )
  )
)

;; Fulfill a promise (+10 PROM points)
(define-public (fulfill-promise (promise-id uint))
  (let (
    (creator tx-sender)
    (current-points (default-to u0 (map-get? PROM-POINTS creator)))
    (promise-data (unwrap! (map-get? PROMISE-METADATA promise-id) ERR-NOT-FOUND))
  )
    (begin
      (asserts! (is-eq (get creator promise-data) creator) ERR-NOT-CREATOR)
      (asserts! (is-eq (get status promise-data) u"active") ERR-ALREADY-FULFILLED)
      
      ;; Update promise status
      (map-set PROMISE-METADATA promise-id (merge promise-data {
        status: u"fulfilled"
      }))
      
      ;; Add 10 PROM points
      (map-set PROM-POINTS creator (+ current-points u10))
      
      (ok promise-id)
    )
  )
)

;; Break a promise (-5 PROM points)
(define-public (break-promise (promise-id uint))
  (let (
    (creator tx-sender)
    (current-points (default-to u0 (map-get? PROM-POINTS creator)))
    (promise-data (unwrap! (map-get? PROMISE-METADATA promise-id) ERR-NOT-FOUND))
  )
    (begin
      (asserts! (is-eq (get creator promise-data) creator) ERR-NOT-CREATOR)
      (asserts! (is-eq (get status promise-data) u"active") ERR-ALREADY-BROKEN)
      
      ;; Update promise status
      (map-set PROMISE-METADATA promise-id (merge promise-data {
        status: u"broken"
      }))
      
      ;; Subtract 5 PROM points (with underflow protection)
      (map-set PROM-POINTS creator (if (> current-points u5) (- current-points u5) u0))
      
      (ok promise-id)
    )
  )
)

;; Get PROM points for an employee
(define-read-only (get-prom-points (employee principal))
  (ok (default-to u0 (map-get? PROM-POINTS employee)))
)

;; Get promise details
(define-read-only (get-promise (promise-id uint))
  (ok (map-get? PROMISE-METADATA promise-id))
)

;; Get all promises for a creator
(define-read-only (get-promises-for-creator (creator principal) (offset uint) (limit uint))
  (ok u0) ;; Simplified for now - would need more complex logic for pagination
)

;; Initialize contract (sets initial PROM points to 0 for contract owner)
(define-public (initialize)
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (map-set PROM-POINTS CONTRACT-OWNER u0)
    (ok true)
  )
)
