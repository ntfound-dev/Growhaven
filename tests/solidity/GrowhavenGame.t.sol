// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;
import {GrowhavenGame} from "../../contracts/GrowhavenGame.sol";

interface Vm {
    function warp(uint256) external;
    function prank(address) external;
    function expectRevert() external;
}

contract GrowhavenGameTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    GrowhavenGame private game;
    address private constant FARMER = address(0xBEEF);
    address private constant CALLBACK_PROXY = address(0xCA11);
    address private constant REACTIVE_SIGNER = address(0xE00A);

    function setUp() public {
        game = new GrowhavenGame(CALLBACK_PROXY);
        game.setReactiveSender(REACTIVE_SIGNER);
        vm.prank(FARMER); game.claimFarm();
    }
    function testFarmClaimAndNFTOwnership() public {
        assert(game.coins(FARMER) == 500);
        assert(game.balanceOf(FARMER, 1) == 6);
        assert(game.ownedPlotCount(FARMER) == 6);
        vm.expectRevert(); vm.prank(FARMER); game.claimFarm();
    }
    function testPlantWaterAndHarvest() public {
        uint256 plotId = game.ownedPlotAt(FARMER, 0);
        vm.prank(FARMER); game.plant(plotId, 1);
        assert(game.balanceOf(FARMER, 1) == 5);
        vm.expectRevert(); vm.prank(FARMER); game.harvest(plotId);
        vm.prank(FARMER); game.water(plotId);
        vm.warp(block.timestamp+31);
        vm.prank(FARMER); game.harvest(plotId);
        assert(game.balanceOf(FARMER, 11) == 3);
        vm.expectRevert(); vm.prank(FARMER); game.harvest(plotId);
    }
    function testBuySellAndUpgrade() public {
        vm.prank(FARMER); game.buySeeds(2, 2);
        assert(game.coins(FARMER) == 468);
        vm.prank(FARMER); game.buyIrrigation();
        assert(game.coins(FARMER) == 218);
        assert(game.balanceOf(FARMER,21) == 1);
        uint256 plotId = game.ownedPlotAt(FARMER,0);
        vm.prank(FARMER); game.plant(plotId,1);
        vm.warp(block.timestamp+33);
        vm.prank(FARMER); game.harvest(plotId);
        assert(game.balanceOf(FARMER,11) == 4);
        vm.prank(FARMER); game.sellHarvest(1,2);
        assert(game.coins(FARMER) == 266);
    }
    function testReactiveCallbackRequiresProxyAndPendingNonce() public {
        vm.prank(FARMER); game.setAutoSell(1,true,24);
        uint256 plotId = game.ownedPlotAt(FARMER,0);
        vm.prank(FARMER);game.plant(plotId,1);
        vm.warp(block.timestamp+41);
        vm.prank(FARMER);game.harvest(plotId);
        vm.expectRevert();vm.prank(FARMER);game.onAutoSell(REACTIVE_SIGNER,1);
        vm.expectRevert();vm.prank(CALLBACK_PROXY);game.onAutoSell(address(0xDEAD),1);
        vm.prank(CALLBACK_PROXY);game.onAutoSell(REACTIVE_SIGNER,1);
        assert(game.coins(FARMER) == 572);
        assert(game.balanceOf(FARMER,11) == 0);
        vm.expectRevert();vm.prank(CALLBACK_PROXY);game.onAutoSell(REACTIVE_SIGNER,1);
    }
    function testCannotPlantWithoutOwningLand() public {
        uint256 plotId=game.ownedPlotAt(FARMER,0);
        vm.expectRevert(); game.plant(plotId,1);
    }
    function testLandTransferUpdatesOwnership() public {
        uint256 plotId=game.ownedPlotAt(FARMER,0);
        vm.prank(FARMER); game.safeTransferFrom(FARMER,address(0xAABB),plotId,1,"");
        assert(game.balanceOf(address(0xAABB),plotId)==1);
        assert(game.ownedPlotCount(FARMER)==5);
        assert(game.ownedPlotCount(address(0xAABB))==1);
    }
}
