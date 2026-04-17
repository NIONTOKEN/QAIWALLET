import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bot, Sparkles, TrendingUp, TrendingDown, Newspaper,
    ChevronRight, Zap, PieChart, ShieldCheck, MessageCircle,
    Info, BarChart3, Activity, Flame, Star, RefreshCw
} from 'lucide-react';

const QAIAssistant = ({ balances, livePrices, t }) => {
    const [activeSection, setActiveSection] = useState('trending');
    const [trending, setTrending] = useState([]);
    const [gainers, setGainers] = useState([]);
    const [loadingTrend, setLoadingTrend] = useState(true);
    const [loadingGainers, setLoadingGainers] = useState(true);
    const [news] = useState([
        { id: 1, title: 'TON Ecosystem Growing!', desc: 'TON TVL continues to attract attention with its rise.', type: 'up', time: '5m ago' },
        { id: 2, title: 'New Web4 Listings!', desc: 'New token listings have started on the QAI platform.', type: 'up', time: '12m ago' },
        { id: 3, title: 'Fed Rate Decision Awaited', desc: 'Volatility may increase in the market, be cautious.', type: 'warn', time: '1h ago' },
        { id: 4, title: 'Monad Mainnet Preparation', desc: 'Monad ecosystem expanding, new dApps on the way.', type: 'up', time: '2h ago' },
    ]);

    const portfolioValue = Object.keys(balances).reduce(
        (acc, id) => acc + (balances[id] * (livePrices[id] || 0)), 0
    );

    const fetchTrending = async () => {
        setLoadingTrend(true);
        try {
            const res = await fetch('https://api.coingecko.com/api/v3/search/trending');
            const data = await res.json();
            setTrending(data?.coins?.slice(0, 10) || []);
        } catch (_) {}
        setLoadingTrend(false);
    };

    const fetchGainers = async () => {
        setLoadingGainers(true);
        try {
            const res = await fetch(
                'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=percent_change_24h_desc&per_page=10&page=1&price_change_percentage=24h'
            );
            const data = await res.json();
            // Sadece pozitif değişim olanları al
            setGainers((data || []).filter(c => (c.price_change_percentage_24h || 0) > 0).slice(0, 10));
        } catch (_) {}
        setLoadingGainers(false);
    };

    useEffect(() => {
        fetchTrending();
        fetchGainers();
    }, []);

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ padding: '20px', paddingBottom: '120px' }}>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <motion.div
                    animate={{ y: [0, -8, 0], scale: [1, 1.04, 1] }}
                    transition={{ repeat: Infinity, duration: 3 }}
                    style={{ width: '80px', height: '80px', background: 'linear-gradient(135deg, var(--primary) 0%, #4338ca 100%)', borderRadius: '50%', margin: '0 auto 12px', display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '0 10px 25px rgba(99,102,241,0.4)' }}
                >
                    <Bot size={42} color="#fff" />
                </motion.div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '900', margin: '0 0 4px 0' }}>QAI HUB</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 'bold' }}>AI-Powered Finance Ecosystem</p>
            </div>

            {/* AI Summary */}
            <div style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.1),rgba(99,102,241,0.02))', padding: '18px', borderRadius: '24px', border: '1px solid rgba(99,102,241,0.2)', marginBottom: '20px', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: -10, right: -10, opacity: 0.08 }}>
                    <Sparkles size={80} color="var(--primary)" />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <Zap size={16} color="var(--primary)" />
                    <span style={{ fontSize: '0.7rem', fontWeight: '900', color: 'var(--primary)' }}>QAI ANALYSIS REPORT</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: '1.5', fontWeight: 'bold', color: '#fff' }}>
                    {portfolioValue > 0
                        ? `Portfolio value ~$${portfolioValue.toFixed(2)}. Market sentiment: POSITIVE (Bull). This is not financial advice.`
                        : 'No active balance to analyze. Market sentiment: POSITIVE (Bull). All decisions are your own responsibility.'}
                </p>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
                {[
                    { id: 'trending', icon: <Flame size={15} />, label: '🔥 Trending' },
                    { id: 'gainers',  icon: <TrendingUp size={15} />, label: '🚀 Top Gainers' },
                    { id: 'news',     icon: <Newspaper size={15} />, label: 'News' },
                    { id: 'guide',    icon: <Info size={15} />, label: 'Guide' },
                ].map(tab => (
                    <motion.div key={tab.id} whileTap={{ scale: 0.95 }} onClick={() => setActiveSection(tab.id)}
                        style={{ flex: 1, padding: '9px 4px', background: activeSection === tab.id ? 'var(--primary)' : 'rgba(255,255,255,0.05)', borderRadius: '13px', color: activeSection === tab.id ? '#fff' : 'var(--text-muted)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '4px', cursor: 'pointer', border: activeSection === tab.id ? 'none' : '1px solid var(--glass-border)', transition: 'all 0.2s' }}>
                        <span style={{ fontSize: '0.65rem', fontWeight: '900', whiteSpace: 'nowrap' }}>{tab.label}</span>
                    </motion.div>
                ))}
            </div>

            <AnimatePresence mode="wait">
                {/* TRENDING */}
                {activeSection === 'trending' && (
                    <motion.div key="trending" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: '900', color: 'var(--text-muted)', letterSpacing: '1px' }}>TRENDING COINS (24H)</span>
                            <motion.div whileTap={{ scale: 0.9 }} onClick={fetchTrending} style={{ cursor: 'pointer' }}>
                                <RefreshCw size={14} color="var(--text-muted)" />
                            </motion.div>
                        </div>
                        {loadingTrend ? <LoadingSpinner /> : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {trending.map((c, i) => {
                                    const item = c.item;
                                    const change = item.data?.price_change_percentage_24h?.usd || 0;
                                    const isUp = change >= 0;
                                    return (
                                        <div key={item.id} style={{ background: 'var(--bg-card)', padding: '14px 16px', borderRadius: '18px', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ width: '22px', textAlign: 'center', fontSize: '0.7rem', fontWeight: '900', color: i < 3 ? '#f59e0b' : 'var(--text-muted)', flexShrink: 0 }}>#{i + 1}</div>
                                            <img src={item.thumb} style={{ width: '34px', height: '34px', borderRadius: '50%', flexShrink: 0 }} alt={item.symbol} />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontWeight: '900', fontSize: '0.85rem' }}>{item.symbol?.toUpperCase()}</div>
                                                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
                                            </div>
                                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                <div style={{ fontSize: '0.78rem', fontWeight: '900' }}>
                                                    {item.data?.price ? `$${parseFloat(item.data.price).toLocaleString(undefined, { maximumFractionDigits: 6 })}` : '—'}
                                                </div>
                                                <div style={{ fontSize: '0.68rem', fontWeight: '700', color: isUp ? '#22c55e' : '#ef4444' }}>
                                                    {isUp ? '▲' : '▼'}{Math.abs(change).toFixed(2)}%
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </motion.div>
                )}

                {/* TOP GAINERS */}
                {activeSection === 'gainers' && (
                    <motion.div key="gainers" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: '900', color: 'var(--text-muted)', letterSpacing: '1px' }}>TOP GAINERS (24H)</span>
                            <motion.div whileTap={{ scale: 0.9 }} onClick={fetchGainers} style={{ cursor: 'pointer' }}>
                                <RefreshCw size={14} color="var(--text-muted)" />
                            </motion.div>
                        </div>
                        {loadingGainers ? <LoadingSpinner /> : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {gainers.map((coin, i) => (
                                    <div key={coin.id} style={{ background: 'var(--bg-card)', padding: '14px 16px', borderRadius: '18px', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '22px', textAlign: 'center', fontSize: '0.7rem', fontWeight: '900', color: i < 3 ? '#22c55e' : 'var(--text-muted)', flexShrink: 0 }}>#{i + 1}</div>
                                        <img src={coin.image} style={{ width: '34px', height: '34px', borderRadius: '50%', flexShrink: 0 }} alt={coin.symbol}
                                            onError={e => { e.target.src = 'https://assets.coingecko.com/coins/images/279/standard/ethereum.png'; }} />
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontWeight: '900', fontSize: '0.85rem' }}>{coin.symbol?.toUpperCase()}</div>
                                            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{coin.name}</div>
                                        </div>
                                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                            <div style={{ fontSize: '0.78rem', fontWeight: '900' }}>
                                                ${coin.current_price?.toLocaleString(undefined, { maximumFractionDigits: 6 }) || '—'}
                                            </div>
                                            <div style={{ fontSize: '0.68rem', fontWeight: '900', color: '#22c55e', background: 'rgba(34,197,94,0.1)', padding: '2px 6px', borderRadius: '6px' }}>
                                                🚀 +{coin.price_change_percentage_24h?.toFixed(2)}%
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </motion.div>
                )}

                {/* NEWS */}
                {activeSection === 'news' && (
                    <motion.div key="news" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {news.map(item => (
                            <div key={item.id} style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '20px', border: '1px solid var(--glass-border)', display: 'flex', gap: '12px' }}>
                                <div style={{ minWidth: '38px', height: '38px', background: item.type === 'up' ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)', borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                    {item.type === 'up' ? <TrendingUp size={18} color="#22c55e" /> : <Activity size={18} color="#f59e0b" />}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ margin: '0 0 4px 0', fontSize: '0.83rem', fontWeight: '900' }}>{item.title}</h4>
                                    <p style={{ margin: '0 0 6px 0', fontSize: '0.68rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>{item.desc}</p>
                                    <span style={{ fontSize: '0.58rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>{item.time}</span>
                                </div>
                            </div>
                        ))}
                    </motion.div>
                )}

                {/* GUIDE */}
                {activeSection === 'guide' && (
                    <motion.div key="guide" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {[
                                { title: 'How to Add a Token?', content: 'Go to Home → tap the + button → search for the token name or contract address → tap ADD.' },
                                { title: 'What is Staking?', content: 'Staking locks your assets for a period to earn APY rewards. Go to Menu → Staking Hub → select a pool → enter amount → Lock & Earn.' },
                                { title: 'How to Receive Crypto?', content: 'Tap Receive on the home screen → select your network → share your QR code or copy the address.' },
                                { title: 'How to Use Swap?', content: 'Tap Swap → select FROM and TO tokens → enter amount → wait for quote → tap Swap. Approval is automatic for ERC20 tokens.' },
                                { title: 'How to Connect to DApps?', content: 'Go to Swap → DApps tab → select a DApp → it opens in browser. Use WalletConnect on the site to connect your wallet.' },
                                { title: 'How to Play Spin Wheel?', content: 'Go to Menu → Earn Center → Spin Wheel. Enter 0.25–100 TON → tap SPIN. TON is sent to QAI treasury. Prizes: points, free spins, TON, or jackpot.' },
                                { title: 'How to Earn APY?', content: 'Go to Earn Center → Mining → select TRX/MON/TON pool → stake min. 100 coins → contact support with TX hash to receive daily rewards.' },
                                { title: 'Security Tips', content: 'Never share your seed phrase. Enable PIN lock in Profile → Security. Your keys are stored only on your device.' },
                            ].map((item, i) => {
                                const [open, setOpen] = React.useState(false);
                                return (
                                    <div key={i} style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--glass-border)', overflow: 'hidden' }}>
                                        <div onClick={() => setOpen(!open)} style={{ padding: '15px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                                            <span style={{ fontSize: '0.82rem', fontWeight: '700' }}>{item.title}</span>
                                            <span style={{ color: 'var(--primary)', fontSize: '1rem' }}>{open ? '−' : '+'}</span>
                                        </div>
                                        {open && (
                                            <div style={{ padding: '0 18px 15px', fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                                                {item.content}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(239,68,68,0.08)', borderRadius: '16px', border: '1px dashed rgba(239,68,68,0.3)' }}>
                            <h4 style={{ margin: '0 0 6px 0', fontSize: '0.78rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <ShieldCheck size={14} /> Important Legal Notice
                            </h4>
                            <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
                                QAI Bot can analyze your wallet balances (read-only) and combine them with general market data. It does not manage, move, or provide financial investment advice. All actions are solely the user's responsibility.
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

const LoadingSpinner = () => (
    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
            style={{ width: '28px', height: '28px', border: '3px solid rgba(99,102,241,0.2)', borderTop: '3px solid var(--primary)', borderRadius: '50%' }} />
        Loading...
    </div>
);

export default QAIAssistant;
