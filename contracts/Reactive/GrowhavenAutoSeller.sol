// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

import {AbstractReactive} from "@reactive/src/base/AbstractReactive.sol";
import {ISystemContract} from "@reactive/src/interfaces/ISystemContract.sol";

/**
 * @notice Reactive Omni / Lasna event-driven Growhaven auto-sell.
 * @dev Subscribes only to GrowhavenGame.AutoSellRequested on Base Sepolia.
 *      Callback is restricted and replay-protected in GrowhavenGame.onAutoSell.
 */
contract GrowhavenAutoSeller is AbstractReactive {
    uint256 public immutable sourceChainId;
    address public immutable game;
    uint256 public immutable destinationChainId;
    uint64 public constant CALLBACK_GAS_LIMIT = 350_000;
    uint256 private constant AUTO_SELL_TOPIC = uint256(keccak256("AutoSellRequested(uint256,address,uint8,uint256)"));

    constructor(uint256 sourceChainId_, address game_, uint256 destinationChainId_) {
        require(sourceChainId_ != 0 && destinationChainId_ != 0 && game_ != address(0), "bad config");
        sourceChainId = sourceChainId_;
        destinationChainId = destinationChainId_;
        game = game_;
        SYSTEM.subscribe(sourceChainId_, game_, AUTO_SELL_TOPIC, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
    }

    function react(LogRecord calldata log_) external override onlySystem {
        if (log_.chainId != sourceChainId || log_.contractAddress != game || log_.topic0 != AUTO_SELL_TOPIC) return;
        (uint256 nonce, address farmer, uint8 crop, uint256 amount) = abi.decode(log_.data, (uint256, address, uint8, uint256));
        if (nonce == 0 || farmer == address(0) || crop < 1 || crop > 3 || amount == 0) return;
        bytes memory payload = abi.encodeWithSignature("onAutoSell(address,uint256)", address(0), nonce);
        SYSTEM.requestCallbackV_1_0(ISystemContract.CallbackConfiguration_V_1_0({
            chainId: destinationChainId,
            recipient: game,
            gasLimit: CALLBACK_GAS_LIMIT,
            payload: payload
        }));
    }
}
