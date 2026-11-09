// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

/**
 * @title GrowhavenGame v0.1 (BASE SEPOLIA TESTNET ONLY)
 * @notice Farming, NFT assets, plot ownership, Coin ledger and marketplace settle ON-CHAIN.
 *         Coin is NOT an ERC20 and cannot be redeemed for real value. No GROW or DXJ token exists here.
 *         Review/audit required before any mainnet deployment or real-money Play-to-Earn.
 * @dev ERC-1155-compatible asset ledger with unique plot-token IDs and stackable seed/produce IDs.
 */
interface IGrowhaven1155Receiver {
    function onERC1155Received(address operator, address from, uint256 id, uint256 amount, bytes calldata data) external returns (bytes4);
    function onERC1155BatchReceived(address operator, address from, uint256[] calldata ids, uint256[] calldata amounts, bytes calldata data) external returns (bytes4);
}

contract GrowhavenGame {
    uint256 public constant PLOT_START = 1_000_000;
    uint256 public constant IRRIGATION_COST = 250;
    uint256 public constant EXPAND_COST = 400;

    address public immutable owner;
    address public immutable callbackProxy;
    address public authorizedReactiveSender;
    uint256 public nextPlotId = PLOT_START;
    uint256 public nextFarmId = 1;
    uint256 public nextAutoSellNonce = 1;
    bool private entered;

    struct Plot { uint8 crop; uint64 plantedAt; uint64 readyAt; bool watered; }
    struct AutoSellRule { bool enabled; uint256 minPrice; }
    struct PendingSale { address farmer; uint8 kind; uint64 requestedAt; uint256 amount; bool settled; }

    mapping(uint256 => Plot) public plots;
    mapping(address => uint256) public coins;
    mapping(address => uint256) public farmIdOf;
    mapping(address => uint8) public irrigationLevel;
    mapping(address => uint8) public farmPlotsMinted;
    mapping(address => mapping(uint8 => AutoSellRule)) public autoSellRules;
    mapping(uint256 => PendingSale) public pendingSales;

    // ERC-1155-like ownership, including ERC-1155 land NFTs with supply exactly one per plot.
    mapping(address => mapping(uint256 => uint256)) private balances;
    mapping(address => mapping(address => bool)) public isApprovedForAll;
    mapping(address => uint256[]) private plotHoldings;
    mapping(uint256 => uint256) private plotIndex;

    event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value);
    event TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values);
    event ApprovalForAll(address indexed account, address indexed operator, bool approved);
    event URI(string value, uint256 indexed id);
    event FarmClaimed(address indexed farmer, uint256 farmId);
    event Planted(address indexed farmer, uint256 indexed plotId, uint8 kind, uint64 readyAt);
    event Watered(address indexed farmer, uint256 indexed plotId, uint64 readyAt);
    event Harvested(address indexed farmer, uint256 indexed plotId, uint8 kind, uint256 amount);
    event SeedsPurchased(address indexed farmer, uint8 indexed kind, uint256 quantity, uint256 cost);
    event HarvestSold(address indexed farmer, uint8 indexed kind, uint256 quantity, uint256 coinReceived);
    event IrrigationPurchased(address indexed farmer);
    event LandExpanded(address indexed farmer, uint256 added);
    // No indexed args; Reactive reads the whole ABI-encoded payload from log.data.
    event AutoSellRequested(uint256 nonce, address farmer, uint8 kind, uint256 amount);
    event AutoSold(uint256 nonce, address indexed farmer, uint8 indexed kind, uint256 amount, uint256 coinReceived);
    event AutoSellConfigured(address indexed farmer, uint8 indexed kind, bool enabled, uint256 minPrice);
    event ReactiveSenderUpdated(address indexed sender);

    error Unauthorized();
    error BadValue();
    error NotOwnerOfPlot();
    error PlotNotEmpty();
    error PlotEmpty();
    error NotReady();
    error AlreadyWatered();
    error NotEnoughCoin();
    error NotEnoughItem();
    error AlreadyStarted();
    error MissingFarm();
    error AlreadyUpgraded();
    error LandCap();
    error Reentrancy();
    error TransferRejected();
    error InvalidCallback();

    modifier nonReentrant() {
        if (entered) revert Reentrancy();
        entered = true;
        _;
        entered = false;
    }
    modifier onlyOwner() { if (msg.sender != owner) revert Unauthorized(); _; }
    modifier farmRequired() { if (farmIdOf[msg.sender] == 0) revert MissingFarm(); _; }

    constructor(address callbackProxy_) {
        owner = msg.sender;
        callbackProxy = callbackProxy_;
    }

    function setReactiveSender(address reactiveSender_) external onlyOwner {
        if (reactiveSender_ == address(0)) revert BadValue();
        authorizedReactiveSender = reactiveSender_;
        emit ReactiveSenderUpdated(reactiveSender_);
    }

    function name() external pure returns (string memory) { return "Growhaven Items and Land"; }
    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return interfaceId == 0x01ffc9a7 || interfaceId == 0xd9b67a26 || interfaceId == 0x0e89341c;
    }
    function uri(uint256 id) external pure returns (string memory) {
        // Portable inline metadata. Replace image references with pinned IPFS for production.
        if (id == 1) return 'data:application/json,{"name":"Growhaven Wheat Seeds","description":"Growhaven farming seed NFT"}';
        if (id == 2) return 'data:application/json,{"name":"Growhaven Carrot Seeds","description":"Growhaven farming seed NFT"}';
        if (id == 3) return 'data:application/json,{"name":"Growhaven Corn Seeds","description":"Growhaven farming seed NFT"}';
        if (id == 11) return 'data:application/json,{"name":"Growhaven Wheat","description":"Growhaven harvested crop NFT"}';
        if (id == 12) return 'data:application/json,{"name":"Growhaven Carrot","description":"Growhaven harvested crop NFT"}';
        if (id == 13) return 'data:application/json,{"name":"Growhaven Corn","description":"Growhaven harvested crop NFT"}';
        if (id == 21) return 'data:application/json,{"name":"Growhaven Irrigation Kit","description":"Growhaven farm upgrade NFT"}';
        if (id >= PLOT_START) return 'data:application/json,{"name":"Growhaven Land Plot","description":"Unique transferable farm plot"}';
        return 'data:application/json,{"name":"Growhaven Unknown Asset"}';
    }

    function balanceOf(address account, uint256 id) public view returns (uint256) {
        if (account == address(0)) revert BadValue();
        return balances[account][id];
    }
    function balanceOfBatch(address[] calldata accounts, uint256[] calldata ids) external view returns (uint256[] memory result) {
        if (accounts.length != ids.length) revert BadValue();
        result = new uint256[](ids.length);
        for (uint256 i; i < ids.length; ++i) result[i] = balanceOf(accounts[i], ids[i]);
    }
    function setApprovalForAll(address operator, bool approved) external {
        if (operator == msg.sender) revert BadValue();
        isApprovedForAll[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }
    function safeTransferFrom(address from, address to, uint256 id, uint256 value, bytes calldata data) external nonReentrant {
        if (msg.sender != from && !isApprovedForAll[from][msg.sender]) revert Unauthorized();
        _move(from, to, id, value);
        emit TransferSingle(msg.sender, from, to, id, value);
        _acceptSingle(to, msg.sender, from, id, value, data);
    }
    function safeBatchTransferFrom(address from, address to, uint256[] calldata ids, uint256[] calldata amounts, bytes calldata data) external nonReentrant {
        if (msg.sender != from && !isApprovedForAll[from][msg.sender]) revert Unauthorized();
        if (ids.length != amounts.length) revert BadValue();
        for (uint256 i; i < ids.length; ++i) _move(from, to, ids[i], amounts[i]);
        emit TransferBatch(msg.sender, from, to, ids, amounts);
        if (to.code.length > 0) {
            try IGrowhaven1155Receiver(to).onERC1155BatchReceived(msg.sender, from, ids, amounts, data) returns (bytes4 magic) {
                if (magic != IGrowhaven1155Receiver.onERC1155BatchReceived.selector) revert TransferRejected();
            } catch { revert TransferRejected(); }
        }
    }
    function _acceptSingle(address to, address operator, address from, uint256 id, uint256 amount, bytes memory data) private {
        if (to.code.length > 0) {
            try IGrowhaven1155Receiver(to).onERC1155Received(operator, from, id, amount, data) returns (bytes4 magic) {
                if (magic != IGrowhaven1155Receiver.onERC1155Received.selector) revert TransferRejected();
            } catch { revert TransferRejected(); }
        }
    }
    function _removeHolding(address from, uint256 id) private {
        uint256 index = plotIndex[id];
        uint256 last = plotHoldings[from].length - 1;
        if (index != last) {
            uint256 moved = plotHoldings[from][last];
            plotHoldings[from][index] = moved;
            plotIndex[moved] = index;
        }
        plotHoldings[from].pop();
        delete plotIndex[id];
    }
    function _move(address from, address to, uint256 id, uint256 value) private {
        if (from == address(0) || to == address(0) || value == 0) revert BadValue();
        if (balances[from][id] < value) revert NotEnoughItem();
        if (id >= PLOT_START && value != 1) revert BadValue();
        balances[from][id] -= value;
        balances[to][id] += value;
        if (id >= PLOT_START && from != to) {
            _removeHolding(from, id);
            plotIndex[id] = plotHoldings[to].length;
            plotHoldings[to].push(id);
        }
    }
    function _mint(address to, uint256 id, uint256 qty) private {
        if (to == address(0) || qty == 0) revert BadValue();
        if (id >= PLOT_START && qty != 1) revert BadValue();
        balances[to][id] += qty;
        if (id >= PLOT_START) {
            plotIndex[id] = plotHoldings[to].length;
            plotHoldings[to].push(id);
        }
        emit TransferSingle(msg.sender, address(0), to, id, qty);
        _acceptSingle(to, msg.sender, address(0), id, qty, "");
    }
    function _burn(address from, uint256 id, uint256 qty) private {
        if (qty == 0 || balances[from][id] < qty || id >= PLOT_START) revert NotEnoughItem();
        balances[from][id] -= qty;
        emit TransferSingle(msg.sender, from, address(0), id, qty);
    }
    function ownedPlotCount(address farmer) external view returns (uint256) { return plotHoldings[farmer].length; }
    function ownedPlotAt(address farmer, uint256 index) external view returns (uint256) { return plotHoldings[farmer][index]; }
    function getPlayer(address farmer) external view returns (uint256 coinBalance, uint256 farmId, uint256 irrigation, uint256 ownedPlots) {
        return (coins[farmer], farmIdOf[farmer], irrigationLevel[farmer], plotHoldings[farmer].length);
    }
    function plotState(uint256 id) external view returns (uint256 crop, uint256 plantedAt, uint256 readyAt, bool watered) {
        Plot storage p = plots[id]; return (p.crop, p.plantedAt, p.readyAt, p.watered);
    }
    function marketPrice(uint8 kind) public pure returns (uint256) {
        if (kind == 1) return 24;
        if (kind == 2) return 38;
        if (kind == 3) return 62;
        revert BadValue();
    }
    function seedPrice(uint8 kind) public pure returns (uint256) {
        if (kind == 1) return 10;
        if (kind == 2) return 16;
        if (kind == 3) return 25;
        revert BadValue();
    }
    function growTime(uint8 kind) public pure returns (uint64) {
        if (kind == 1) return 40;
        if (kind == 2) return 70;
        if (kind == 3) return 110;
        revert BadValue();
    }
    function claimFarm() external nonReentrant {
        if (farmIdOf[msg.sender] != 0) revert AlreadyStarted();
        farmIdOf[msg.sender] = nextFarmId++;
        coins[msg.sender] = 500;
        _mint(msg.sender, 1, 6); _mint(msg.sender, 2, 3); _mint(msg.sender, 3, 2);
        for (uint256 i; i < 6; ++i) _mint(msg.sender, nextPlotId++, 1);
        farmPlotsMinted[msg.sender] = 6;
        emit FarmClaimed(msg.sender, farmIdOf[msg.sender]);
    }
    function buySeeds(uint8 kind, uint256 qty) external nonReentrant farmRequired {
        if (qty == 0 || qty > 1000) revert BadValue();
        uint256 cost = seedPrice(kind) * qty;
        if (coins[msg.sender] < cost) revert NotEnoughCoin();
        coins[msg.sender] -= cost;
        _mint(msg.sender, kind, qty);
        emit SeedsPurchased(msg.sender, kind, qty, cost);
    }
    function plant(uint256 plotId, uint8 kind) external nonReentrant farmRequired {
        if (balances[msg.sender][plotId] != 1 || plotId < PLOT_START) revert NotOwnerOfPlot();
        Plot storage p = plots[plotId];
        if (p.crop != 0) revert PlotNotEmpty();
        uint64 duration = growTime(kind);
        _burn(msg.sender, kind, 1);
        p.crop = kind;
        p.plantedAt = uint64(block.timestamp);
        p.readyAt = uint64(block.timestamp) + duration - (irrigationLevel[msg.sender] != 0 ? 8 : 0);
        p.watered = false;
        emit Planted(msg.sender, plotId, kind, p.readyAt);
    }
    function water(uint256 plotId) external nonReentrant farmRequired {
        if (balances[msg.sender][plotId] != 1) revert NotOwnerOfPlot();
        Plot storage p = plots[plotId];
        if (p.crop == 0) revert PlotEmpty();
        if (p.watered) revert AlreadyWatered();
        if (block.timestamp >= p.readyAt) revert NotReady();
        p.watered = true;
        p.readyAt -= 10;
        emit Watered(msg.sender, plotId, p.readyAt);
    }
    function harvest(uint256 plotId) external nonReentrant farmRequired {
        if (balances[msg.sender][plotId] != 1) revert NotOwnerOfPlot();
        Plot storage p = plots[plotId];
        if (p.crop == 0) revert PlotEmpty();
        if (block.timestamp < p.readyAt) revert NotReady();
        uint8 kind = p.crop;
        uint256 amount = 3 + (irrigationLevel[msg.sender] != 0 ? 1 : 0);
        delete plots[plotId];
        _mint(msg.sender, 10 + uint256(kind), amount);
        emit Harvested(msg.sender, plotId, kind, amount);
        AutoSellRule memory rule = autoSellRules[msg.sender][kind];
        if (rule.enabled && marketPrice(kind) >= rule.minPrice) {
            uint256 nonce = nextAutoSellNonce++;
            pendingSales[nonce] = PendingSale(msg.sender, kind, uint64(block.timestamp), amount, false);
            emit AutoSellRequested(nonce, msg.sender, kind, amount);
        }
    }
    function sellHarvest(uint8 kind, uint256 qty) external nonReentrant farmRequired {
        if (qty == 0 || qty > 1000) revert BadValue();
        uint256 received = marketPrice(kind) * qty;
        _burn(msg.sender, 10 + uint256(kind), qty);
        coins[msg.sender] += received;
        emit HarvestSold(msg.sender, kind, qty, received);
    }
    function buyIrrigation() external nonReentrant farmRequired {
        if (irrigationLevel[msg.sender] != 0) revert AlreadyUpgraded();
        if (coins[msg.sender] < IRRIGATION_COST) revert NotEnoughCoin();
        coins[msg.sender] -= IRRIGATION_COST;
        irrigationLevel[msg.sender] = 1;
        _mint(msg.sender, 21, 1);
        emit IrrigationPurchased(msg.sender);
    }
    function expandLand() external nonReentrant farmRequired {
        if (farmPlotsMinted[msg.sender] >= 12) revert LandCap();
        if (coins[msg.sender] < EXPAND_COST) revert NotEnoughCoin();
        coins[msg.sender] -= EXPAND_COST;
        uint256 n = 12 - farmPlotsMinted[msg.sender];
        if (n > 4) n = 4;
        farmPlotsMinted[msg.sender] += uint8(n);
        for (uint256 i; i < n; ++i) _mint(msg.sender, nextPlotId++, 1);
        emit LandExpanded(msg.sender, n);
    }
    function setAutoSell(uint8 kind, bool enabled, uint256 minPrice) external farmRequired {
        marketPrice(kind); // validate kind
        if (minPrice > 1_000_000) revert BadValue();
        autoSellRules[msg.sender][kind] = AutoSellRule(enabled, minPrice);
        emit AutoSellConfigured(msg.sender, kind, enabled, minPrice);
    }
    /** @dev Can ONLY settle an actual recorded Harvest event; proxy and Reactive sender both checked. */
    function onAutoSell(address reactiveSender, uint256 nonce) external nonReentrant {
        if (msg.sender != callbackProxy || reactiveSender != authorizedReactiveSender || reactiveSender == address(0)) revert InvalidCallback();
        PendingSale storage pending = pendingSales[nonce];
        if (pending.farmer == address(0) || pending.settled || block.timestamp > uint256(pending.requestedAt) + 1 days) revert InvalidCallback();
        AutoSellRule memory rule = autoSellRules[pending.farmer][pending.kind];
        if (!rule.enabled || marketPrice(pending.kind) < rule.minPrice) revert InvalidCallback();
        address farmer = pending.farmer;
        uint8 kind = pending.kind;
        uint256 amount = pending.amount;
        pending.settled = true;
        if (balances[farmer][10+uint256(kind)] < amount) revert NotEnoughItem();
        _burn(farmer, 10+uint256(kind), amount);
        uint256 reward = marketPrice(kind)*amount;
        coins[farmer] += reward;
        emit AutoSold(nonce, farmer, kind, amount, reward);
    }
}
