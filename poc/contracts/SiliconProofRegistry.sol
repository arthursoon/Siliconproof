// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title SiliconProofRegistry
/// @notice Custody and lab-attestation registry for open-market semiconductor lots.
/// @dev Only identifiers and hashes are stored. Lab reports stay encrypted off-chain;
///      the SHA-256 digest of the encrypted file is anchored here.
contract SiliconProofRegistry {
    enum Status { None, VerificationRequired, Verified, Rejected, RecheckRequired }
    enum Action { Registered, Attested, RejectedByLab, Transferred, SplitFrom, SplitInto, ResealApproved }

    struct Lot {
        Status status;
        address holder;
        address lab;
        uint64 quantity;
        uint64 registeredQuantity;
        bytes32 parentId;
        bytes32 partHash;
        bytes32 sealHash;
        bytes32 reportSha256;
    }

    struct CustodyEvent {
        Action action;
        address actor;
        address holder;
        uint64 quantity;
        uint64 timestamp;
        bytes32 sealHash;
    }

    address public immutable admin;
    mapping(address => bool) public isDistributor;
    mapping(address => bool) public isAccreditedLab;
    mapping(bytes32 => Lot) private _lots;
    mapping(bytes32 => CustodyEvent[]) private _custody;

    event DistributorSet(address indexed account, bool allowed);
    event LabSet(address indexed account, bool accredited);
    event LotRegistered(bytes32 indexed lotId, address indexed distributor, bytes32 partHash, uint64 quantity, bytes32 sealHash);
    event LotAttested(bytes32 indexed lotId, address indexed lab, bytes32 reportSha256, bytes32 sealHash);
    event LotRejected(bytes32 indexed lotId, address indexed lab, bytes32 reportSha256);
    event CustodyTransferred(bytes32 indexed lotId, address indexed from, address indexed to, uint64 quantity, bytes32 sealHash);
    event LotSplit(bytes32 indexed parentId, bytes32 indexed childId, uint64 childQuantity, uint64 parentRemaining);
    event ResealApproved(bytes32 indexed lotId, address indexed lab, bytes32 sealHash, uint64 quantity);
    event BuyerVerified(bytes32 indexed lotId, address indexed buyer, address indexed lab, bytes32 reportSha256, uint256 custodyEvents);

    error NotAdmin();
    error NotAuthorizedDistributor(address caller);
    error NotAccreditedLab(address caller);
    error NotCurrentHolder(address caller, address holder);
    error LotAlreadyExists(bytes32 lotId);
    error UnknownLot(bytes32 lotId);
    error LotNotPending(bytes32 lotId, Status status);
    error LotNotVerified(bytes32 lotId, Status status);
    error LotNotAwaitingRecheck(bytes32 lotId, Status status);
    error SealMismatch(bytes32 expected, bytes32 presented);
    error QuantityMismatch(uint64 expected, uint64 presented);
    error ReportHashMismatch(bytes32 expected, bytes32 presented);
    error InvalidQuantity();
    error InvalidInput();

    constructor() { admin = msg.sender; }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    function setDistributor(address account, bool allowed) external onlyAdmin {
        isDistributor[account] = allowed;
        emit DistributorSet(account, allowed);
    }

    function setLab(address account, bool accredited) external onlyAdmin {
        isAccreditedLab[account] = accredited;
        emit LabSet(account, accredited);
    }

    /// @notice Scenario 1: a distributor registers an open-market lot as verification_required.
    function registerLot(bytes32 lotId, bytes32 partHash, uint64 quantity, bytes32 sealHash) external {
        if (!isDistributor[msg.sender]) revert NotAuthorizedDistributor(msg.sender);
        if (lotId == 0 || partHash == 0 || sealHash == 0) revert InvalidInput();
        if (quantity == 0) revert InvalidQuantity();
        if (_lots[lotId].status != Status.None) revert LotAlreadyExists(lotId);

        Lot storage lot = _lots[lotId];
        lot.status = Status.VerificationRequired;
        lot.holder = msg.sender;
        lot.quantity = quantity;
        lot.registeredQuantity = quantity;
        lot.partHash = partHash;
        lot.sealHash = sealHash;
        _record(lotId, Action.Registered);
        emit LotRegistered(lotId, msg.sender, partHash, quantity, sealHash);
    }

    /// @notice Scenario 2: an accredited lab anchors the encrypted report hash and reseals the lot.
    function attestLot(bytes32 lotId, bytes32 reportSha256, bytes32 newSealHash) external {
        if (_lots[lotId].status == Status.RecheckRequired) revert LotNotPending(lotId, Status.RecheckRequired);
        Lot storage lot = _pendingForLab(lotId, reportSha256);
        if (newSealHash == 0) revert InvalidInput();
        lot.status = Status.Verified;
        lot.sealHash = newSealHash;
        _record(lotId, Action.Attested);
        emit LotAttested(lotId, msg.sender, reportSha256, newSealHash);
    }

    /// @notice An accredited lab rejects a suspect lot, or a reseal it cannot accept. Rejection is permanent.
    function rejectLot(bytes32 lotId, bytes32 reportSha256) external {
        Lot storage lot = _pendingForLab(lotId, reportSha256);
        lot.status = Status.Rejected;
        _record(lotId, Action.RejectedByLab);
        emit LotRejected(lotId, msg.sender, reportSha256);
    }

    /// @notice Scenario 3: the holder transfers a verified lot, presenting its intact seal and full quantity.
    function transferCustody(bytes32 lotId, address to, bytes32 presentedSealHash, uint64 presentedQuantity) external {
        Lot storage lot = _heldAndVerified(lotId);
        if (to == address(0) || to == msg.sender) revert InvalidInput();
        if (presentedSealHash != lot.sealHash) revert SealMismatch(lot.sealHash, presentedSealHash);
        if (presentedQuantity != lot.quantity) revert QuantityMismatch(lot.quantity, presentedQuantity);

        lot.holder = to;
        _record(lotId, Action.Transferred);
        emit CustodyTransferred(lotId, msg.sender, to, lot.quantity, lot.sealHash);
    }

    /// @notice Scenario 4: carve a child lot (down to 1 unit) out of a verified parent.
    /// @dev Units leave the parent exactly as they enter the child, so the total is conserved.
    ///      Opening a box breaks the lab's seal, so both records wait for a lab to check the reseal.
    function splitLot(
        bytes32 parentId,
        bytes32 childId,
        uint64 childQuantity,
        bytes32 presentedSealHash,
        bytes32 childSealHash,
        bytes32 newParentSealHash
    ) external {
        Lot storage parent = _heldAndVerified(parentId);
        if (childId == 0 || childSealHash == 0 || newParentSealHash == 0 || childSealHash == newParentSealHash) revert InvalidInput();
        if (presentedSealHash != parent.sealHash) revert SealMismatch(parent.sealHash, presentedSealHash);
        if (childQuantity == 0 || childQuantity >= parent.quantity) revert InvalidQuantity();
        if (_lots[childId].status != Status.None) revert LotAlreadyExists(childId);

        parent.status = Status.RecheckRequired;
        parent.quantity -= childQuantity;
        parent.sealHash = newParentSealHash;

        Lot storage child = _lots[childId];
        child.status = Status.RecheckRequired;
        child.holder = msg.sender;
        child.lab = parent.lab;
        child.quantity = childQuantity;
        child.registeredQuantity = childQuantity;
        child.parentId = parentId;
        child.partHash = parent.partHash;
        child.sealHash = childSealHash;
        child.reportSha256 = parent.reportSha256;

        _record(parentId, Action.SplitFrom);
        _record(childId, Action.SplitInto);
        emit LotSplit(parentId, childId, childQuantity, parent.quantity);
    }

    /// @notice An accredited lab confirms the new seal and count after a split. Only then can the lot move.
    function approveReseal(bytes32 lotId, bytes32 presentedSealHash, uint64 presentedQuantity) external {
        if (!isAccreditedLab[msg.sender]) revert NotAccreditedLab(msg.sender);
        Lot storage lot = _lots[lotId];
        if (lot.status == Status.None) revert UnknownLot(lotId);
        if (lot.status != Status.RecheckRequired) revert LotNotAwaitingRecheck(lotId, lot.status);
        if (presentedSealHash != lot.sealHash) revert SealMismatch(lot.sealHash, presentedSealHash);
        if (presentedQuantity != lot.quantity) revert QuantityMismatch(lot.quantity, presentedQuantity);

        lot.status = Status.Verified;
        _record(lotId, Action.ResealApproved);
        emit ResealApproved(lotId, msg.sender, presentedSealHash, presentedQuantity);
    }

    /// @notice Scenario 5: free read-only check of a lot against the report and seal in the buyer's hands.
    function verifyLot(bytes32 lotId, bytes32 reportSha256, bytes32 sealHash)
        public view returns (Lot memory lot, CustodyEvent[] memory custody)
    {
        lot = _lots[lotId];
        if (lot.status == Status.None) revert UnknownLot(lotId);
        if (lot.status != Status.Verified) revert LotNotVerified(lotId, lot.status);
        if (lot.reportSha256 != reportSha256) revert ReportHashMismatch(lot.reportSha256, reportSha256);
        if (lot.sealHash != sealHash) revert SealMismatch(lot.sealHash, sealHash);
        custody = getLineage(lotId);
    }

    /// @notice Same check as verifyLot, leaving an auditable receipt on-chain.
    function recordVerification(bytes32 lotId, bytes32 reportSha256, bytes32 sealHash) external {
        (Lot memory lot, CustodyEvent[] memory custody) = verifyLot(lotId, reportSha256, sealHash);
        emit BuyerVerified(lotId, msg.sender, lot.lab, lot.reportSha256, custody.length);
    }

    function getLot(bytes32 lotId) external view returns (Lot memory) {
        if (_lots[lotId].status == Status.None) revert UnknownLot(lotId);
        return _lots[lotId];
    }

    /// @notice Full lineage, oldest first: each ancestor's events up to the split, then the lot's own.
    function getLineage(bytes32 lotId) public view returns (CustodyEvent[] memory lineage) {
        uint256 total;
        for (bytes32 id = lotId; id != 0; id = _lots[id].parentId) total += _custodyCountBefore(id, lotId);
        lineage = new CustodyEvent[](total);
        for (bytes32 id = lotId; id != 0; id = _lots[id].parentId) {
            uint256 n = _custodyCountBefore(id, lotId);
            for (uint256 i = n; i > 0; --i) lineage[--total] = _custody[id][i - 1];
        }
    }

    /// @dev Parent events recorded after the split belong to the parent only.
    mapping(bytes32 => uint256) private _parentEventsAtSplit;

    function _custodyCountBefore(bytes32 id, bytes32 leaf) private view returns (uint256) {
        if (id == leaf) return _custody[id].length;
        bytes32 child = leaf;
        while (_lots[child].parentId != id) child = _lots[child].parentId;
        return _parentEventsAtSplit[child];
    }

    function _pendingForLab(bytes32 lotId, bytes32 reportSha256) private returns (Lot storage lot) {
        if (!isAccreditedLab[msg.sender]) revert NotAccreditedLab(msg.sender);
        lot = _lots[lotId];
        if (lot.status == Status.None) revert UnknownLot(lotId);
        if (lot.status != Status.VerificationRequired && lot.status != Status.RecheckRequired) revert LotNotPending(lotId, lot.status);
        if (reportSha256 == 0) revert InvalidInput();
        lot.lab = msg.sender;
        lot.reportSha256 = reportSha256;
    }

    function _heldAndVerified(bytes32 lotId) private view returns (Lot storage lot) {
        lot = _lots[lotId];
        if (lot.status == Status.None) revert UnknownLot(lotId);
        if (msg.sender != lot.holder) revert NotCurrentHolder(msg.sender, lot.holder);
        if (lot.status != Status.Verified) revert LotNotVerified(lotId, lot.status);
    }

    function _record(bytes32 lotId, Action action) private {
        Lot storage lot = _lots[lotId];
        if (action == Action.SplitInto) _parentEventsAtSplit[lotId] = _custody[lot.parentId].length;
        _custody[lotId].push(CustodyEvent(action, msg.sender, lot.holder, lot.quantity, uint64(block.timestamp), lot.sealHash));
    }
}
