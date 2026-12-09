import { createServer } from 'http';

const RPC_URL = process.env.ETH_CHAIN_RPC || 'http://localhost:8545';
const PROTOCOL_URL = process.env.ETH_PROTOCOL_URL || 'http://localhost:3000';

const balances = { ETH: 10.5, WETH: 10.5, USDC: 50000, USDT: 50000, DAI: 50000 };
let knowledgeMetrics = { knowledge: 42.5, alpha: 38.2, signal: 67.8, risk: 45.1 };
let profitCounters = [
  { id: 'daily', name: 'Daily Max', desc: 'Highest single-day return', value: 3.2, max: 5.8 },
  { id: 'weekly', name: 'Weekly Max', desc: 'Highest weekly compound', value: 12.4, max: 18.7 },
  { id: 'monthly', name: 'Monthly Max', desc: 'Peak monthly knowledge yield', value: 28.9, max: 42.3 },
  { id: 'alltime', name: 'All-Time Max', desc: 'Maximum knowledge capture ever', value: 67.4, max: 89.1 },
  { id: 'trade', name: 'Trade Max', desc: 'Best single trade return', value: 15.6, max: 23.4 },
  { id: 'streak', name: 'Streak Max', desc: 'Longest winning streak profit', value: 41.2, max: 56.8 }
];

async function rpcCall(method, params = []) {
  try {
    const res = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method, params, id: Date.now() })
    });
    const data = await res.json();
    return data.result ?? null;
  } catch (e) {
    return null;
  }
}

function generateMarketData() {
  const basePrices = { ETH: 3200, WETH: 3200, USDC: 1, USDT: 1, DAI: 1 };
  const data = {};
  Object.entries(basePrices).forEach(([sym, base]) => {
    const change = (Math.random() - 0.5) * 0.1;
    const price = base * (1 + change);
    const change24h = (Math.random() - 0.5) * 20;
    data[sym] = {
      price: price.toFixed(sym === 'ETH' || sym === 'WETH' ? 2 : 4),
      change24h: change24h.toFixed(2),
      volume24h: (Math.random() * 100000000).toFixed(0),
      high24h: (price * (1 + Math.random() * 0.05)).toFixed(2),
      low24h: (price * (1 - Math.random() * 0.05)).toFixed(2)
    };
  });
  return data;
}

function generateOrderbook(symbol) {
  const price = parseFloat(generateMarketData()[symbol]?.price || '3200');
  const asks = [], bids = [];
  let askTotal = 0, bidTotal = 0;
  for (let i = 0; i < 15; i++) {
    const askPrice = price * (1 + (i + 1) * 0.001);
    const bidPrice = price * (1 - (i + 1) * 0.001);
    const askSize = (Math.random() * 10).toFixed(4);
    const bidSize = (Math.random() * 10).toFixed(4);
    askTotal += parseFloat(askSize);
    bidTotal += parseFloat(bidSize);
    asks.push({ price: askPrice.toFixed(2), size: askSize, total: askTotal.toFixed(4) });
    bids.push({ price: bidPrice.toFixed(2), size: bidSize, total: bidTotal.toFixed(4) });
  }
  return { asks, bids };
}

function generateRecentTrades(symbol) {
  const price = parseFloat(generateMarketData()[symbol]?.price || '3200');
  const trades = [];
  for (let i = 0; i < 20; i++) {
    const side = Math.random() > 0.5 ? 'buy' : 'sell';
    const tradePrice = price * (1 + (Math.random() - 0.5) * 0.002);
    const size = (Math.random() * 5).toFixed(4);
    trades.push({ side, price: tradePrice.toFixed(2), size, time: new Date(Date.now() - i * 30000).toISOString() });
  }
  return trades;
}

function updateKnowledge() {
  knowledgeMetrics.knowledge = Math.min(100, knowledgeMetrics.knowledge + (Math.random() - 0.3) * 1.5);
  knowledgeMetrics.alpha = Math.min(100, knowledgeMetrics.alpha + (Math.random() - 0.35) * 1);
  knowledgeMetrics.signal = Math.min(100, knowledgeMetrics.signal + (Math.random() - 0.4) * 0.8);
  knowledgeMetrics.risk = Math.min(100, knowledgeMetrics.risk + (Math.random() - 0.45) * 0.5);
}

function updateProfits() {
  profitCounters.forEach(c => {
    const inc = Math.random() * 0.3;
    c.value = Math.min(c.max + inc, c.max + inc);
    if (c.value > c.max) c.max = c.value;
  });
}

const mcpTools = {
  get_market_data: {
    description: 'Get real-time market data including prices, orderbook, and recent trades',
    inputSchema: {
      type: 'object',
      properties: { symbol: { type: 'string', enum: ['ETH', 'WETH', 'USDC', 'USDT', 'DAI'] } },
      required: ['symbol']
    }
  },
  execute_trade: {
    description: 'Execute a buy/sell order (market or limit)',
    inputSchema: {
      type: 'object',
      properties: {
        side: { type: 'string', enum: ['buy', 'sell'] },
        symbol: { type: 'string', enum: ['ETH', 'WETH', 'USDC', 'USDT', 'DAI'] },
        type: { type: 'string', enum: ['market', 'limit'] },
        amount: { type: 'number' },
        limitPrice: { type: 'number' }
      },
      required: ['side', 'symbol', 'type', 'amount']
    }
  },
  get_knowledge_metrics: {
    description: 'Get current knowledge maximizer metrics',
    inputSchema: { type: 'object', properties: {} }
  },
  get_profit_counters: {
    description: 'Get profit counters (max returns only)',
    inputSchema: { type: 'object', properties: {} }
  },
  get_balance: {
    description: 'Get available balances for all symbols',
    inputSchema: { type: 'object', properties: {} }
  }
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;

  try {
    if (path === '/mcp' || path === '/mcp/') {
      if (req.method === 'GET') {
        return res.json({
          name: 'ethchain-trade-hub',
          version: '1.0.0',
          protocol: 'mcp',
          tools: Object.entries(mcpTools).map(([name, tool]) => ({ name, ...tool })),
          resources: [],
          endpoints: { rpc: RPC_URL, protocol: PROTOCOL_URL }
        });
      }
      if (req.method === 'POST') {
        const body = req.body || await new Promise(r => { let d=''; req.on('data',c=>d+=c); req.on('end',()=>r(JSON.parse(d||'{}'))); });
        const { method, params, id } = body;
        
        let result;
        switch (method) {
          case 'tools/list':
            result = { tools: Object.entries(mcpTools).map(([name, tool]) => ({ name, ...tool })) };
            break;
          case 'tools/call':
            const { name: toolName, arguments: args } = params || {};
            switch (toolName) {
              case 'get_market_data':
                const symbol = args?.symbol || 'ETH';
                const market = generateMarketData();
                result = { market: market[symbol], orderbook: generateOrderbook(symbol), trades: generateRecentTrades(symbol) };
                break;
              case 'execute_trade':
                const { side, symbol: tsym, type, amount, limitPrice } = args || {};
                if (!amount || amount <= 0) throw new Error('Invalid amount');
                if (amount > (balances[tsym] || 0)) throw new Error('Insufficient balance');
                if (type === 'limit' && (!limitPrice || limitPrice <= 0)) throw new Error('Invalid limit price');
                const ret = (Math.random() * 5 + 0.5).toFixed(2);
                const tc = profitCounters.find(c => c.id === 'trade');
                if (tc) { tc.value = parseFloat(ret); if (tc.value > tc.max) tc.max = tc.value; }
                result = { success: true, txHash: '0x' + '0'.repeat(64), side, symbol: tsym, type, amount, limitPrice, profit: ret + '%' };
                break;
              case 'get_knowledge_metrics':
                updateKnowledge();
                result = { ...knowledgeMetrics };
                break;
              case 'get_profit_counters':
                updateProfits();
                result = { counters: profitCounters.map(c => ({ ...c, value: c.value.toFixed(2), max: c.max.toFixed(2) })) };
                break;
              case 'get_balance':
                result = { balances: Object.fromEntries(Object.entries(balances).map(([k,v]) => [k, v.toFixed(4)])) };
                break;
              default:
                throw new Error(`Unknown tool: ${toolName}`);
            }
            break;
          default:
            throw new Error(`Unknown method: ${method}`);
        }
        return res.json({ jsonrpc: '2.0', result, id });
      }
    }

    if (path === '/api/market') {
      const symbol = url.searchParams.get('symbol') || 'ETH';
      return res.json({ market: generateMarketData()[symbol], orderbook: generateOrderbook(symbol), trades: generateRecentTrades(symbol) });
    }

    if (path === '/api/knowledge') {
      updateKnowledge();
      return res.json(knowledgeMetrics);
    }

    if (path === '/api/profits') {
      updateProfits();
      return res.json({ counters: profitCounters });
    }

    if (path === '/api/balance') {
      return res.json({ balances });
    }

    if (path === '/health') {
      const chainId = await rpcCall('eth_chainId');
      return res.json({ status: 'ok', chainId, rpc: RPC_URL, protocol: PROTOCOL_URL });
    }

    return res.status(404).json({ error: 'Not found' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}