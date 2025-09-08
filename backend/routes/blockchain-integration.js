const express = require('express');
const { asyncHandler } = require('../middleware/asyncHandler');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Stacks API configuration
const STACKS_NETWORK = process.env.STACKS_NETWORK || 'testnet';
const STACKS_API_URL = process.env.STACKS_API_URL || 'https://stacks-node-api.testnet.stacks.co';
const CONTRACT_ADDRESS = process.env.STACKS_CONTRACT_ADDRESS || 'SP2PABAF9FTAJYNFZH93XENAJQFV0H7F8ZDMK0ED3';
const CONTRACT_NAME = process.env.STACKS_CONTRACT_NAME || 'credence';

/**
 * Create a promise on the blockchain
 * POST /api/blockchain/create-promise
 */
router.post('/create-promise', authenticateToken, asyncHandler(async (req, res) => {
  const { title, category, deadline } = req.body;
  const user = req.user;

  // Validate input
  if (!title || !category || !deadline) {
    return res.status(400).json({
      success: false,
      message: 'Title, category, and deadline are required'
    });
  }

  // Validate category
  const validCategories = ['Technical', 'Non-Technical'];
  if (!validCategories.includes(category)) {
    return res.status(400).json({
      success: false,
      message: 'Category must be either "Technical" or "Non-Technical"'
    });
  }

  try {
    // Call the smart contract
    const contractCall = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'create-promise',
      functionArgs: [
        title,
        category,
        deadline
      ],
      senderKey: user.privateKey, // This should be stored securely
      network: STACKS_NETWORK
    };

    // Make the contract call
    const response = await fetch(`${STACKS_API_URL}/v2/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(contractCall)
    });

    const result = await response.json();

    if (result.txid) {
      res.json({
        success: true,
        message: 'Promise created on blockchain',
        data: {
          txid: result.txid,
          promiseId: result.txid, // In a real implementation, you'd parse this from the contract response
          title,
          category,
          deadline,
          creator: user.walletAddress,
          status: 'active'
        }
      });
    } else {
      throw new Error('Failed to create promise on blockchain');
    }
  } catch (error) {
    console.error('Blockchain promise creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create promise on blockchain',
      error: error.message
    });
  }
}));

/**
 * Fulfill a promise on the blockchain
 * POST /api/blockchain/fulfill-promise
 */
router.post('/fulfill-promise', authenticateToken, asyncHandler(async (req, res) => {
  const { promiseId } = req.body;
  const user = req.user;

  if (!promiseId) {
    return res.status(400).json({
      success: false,
      message: 'Promise ID is required'
    });
  }

  try {
    const contractCall = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'fulfill-promise',
      functionArgs: [promiseId],
      senderKey: user.privateKey,
      network: STACKS_NETWORK
    };

    const response = await fetch(`${STACKS_API_URL}/v2/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(contractCall)
    });

    const result = await response.json();

    if (result.txid) {
      res.json({
        success: true,
        message: 'Promise fulfilled on blockchain',
        data: {
          txid: result.txid,
          promiseId,
          status: 'fulfilled',
          promPointsChange: 10
        }
      });
    } else {
      throw new Error('Failed to fulfill promise on blockchain');
    }
  } catch (error) {
    console.error('Blockchain promise fulfillment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fulfill promise on blockchain',
      error: error.message
    });
  }
}));

/**
 * Break a promise on the blockchain
 * POST /api/blockchain/break-promise
 */
router.post('/break-promise', authenticateToken, asyncHandler(async (req, res) => {
  const { promiseId } = req.body;
  const user = req.user;

  if (!promiseId) {
    return res.status(400).json({
      success: false,
      message: 'Promise ID is required'
    });
  }

  try {
    const contractCall = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'break-promise',
      functionArgs: [promiseId],
      senderKey: user.privateKey,
      network: STACKS_NETWORK
    };

    const response = await fetch(`${STACKS_API_URL}/v2/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(contractCall)
    });

    const result = await response.json();

    if (result.txid) {
      res.json({
        success: true,
        message: 'Promise broken on blockchain',
        data: {
          txid: result.txid,
          promiseId,
          status: 'broken',
          promPointsChange: -5
        }
      });
    } else {
      throw new Error('Failed to break promise on blockchain');
    }
  } catch (error) {
    console.error('Blockchain promise breaking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to break promise on blockchain',
      error: error.message
    });
  }
}));

/**
 * Get PROM points for a user
 * GET /api/blockchain/prom-points/:address
 */
router.get('/prom-points/:address', asyncHandler(async (req, res) => {
  const { address } = req.params;

  try {
    const contractCall = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-prom-points',
      functionArgs: [address],
      network: STACKS_NETWORK
    };

    const response = await fetch(`${STACKS_API_URL}/v2/contracts/call-read`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(contractCall)
    });

    const result = await response.json();

    if (result.okay && result.result) {
      res.json({
        success: true,
        data: {
          address,
          promPoints: parseInt(result.result.replace('u', ''))
        }
      });
    } else {
      throw new Error('Failed to get PROM points');
    }
  } catch (error) {
    console.error('Get PROM points error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get PROM points',
      error: error.message
    });
  }
}));

/**
 * Get promise details from blockchain
 * GET /api/blockchain/promise/:promiseId
 */
router.get('/promise/:promiseId', asyncHandler(async (req, res) => {
  const { promiseId } = req.params;

  try {
    const contractCall = {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: 'get-promise',
      functionArgs: [promiseId],
      network: STACKS_NETWORK
    };

    const response = await fetch(`${STACKS_API_URL}/v2/contracts/call-read`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(contractCall)
    });

    const result = await response.json();

    if (result.okay && result.result) {
      // Parse the contract response
      const promiseData = parsePromiseData(result.result);
      
      res.json({
        success: true,
        data: {
          promiseId,
          ...promiseData
        }
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Promise not found on blockchain'
      });
    }
  } catch (error) {
    console.error('Get promise error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get promise from blockchain',
      error: error.message
    });
  }
}));

/**
 * Helper function to parse promise data from contract response
 */
function parsePromiseData(contractResult) {
  // This is a simplified parser - in a real implementation,
  // you'd need to properly parse the Clarity response format
  try {
    const data = JSON.parse(contractResult);
    return {
      title: data.title,
      category: data.category,
      deadline: data.deadline,
      creator: data.creator,
      status: data.status
    };
  } catch (error) {
    console.error('Error parsing promise data:', error);
    return null;
  }
}

/**
 * Get contract information
 * GET /api/blockchain/contract-info
 */
router.get('/contract-info', asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      network: STACKS_NETWORK,
      apiUrl: STACKS_API_URL,
      explorerUrl: STACKS_NETWORK === 'testnet' 
        ? 'https://explorer.stacks.co/?chain=testnet'
        : 'https://explorer.stacks.co/?chain=mainnet'
    }
  });
}));

module.exports = router;
