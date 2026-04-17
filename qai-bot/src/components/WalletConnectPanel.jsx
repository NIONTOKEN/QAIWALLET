import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, X, Check, AlertTriangle, Wifi, WifiOff, ChevronRight, Copy, ExternalLink, Zap, Shield, QrCode } from 'lucide-react';
import {
  initWalletConnect, connectWithUri, approveSession, rejectSession,
  approveRequest, rejectRequest, getActiveSessions, disconnectSession,
  signEvmRequest
} from '../walletConnectService';

const WalletConnectPanel = ({ walletData, onClose }) => {
  const [uri, setUri] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState({});
  const [pendingProposal, setPendingProposal] = useState(null);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | connecting | connected | signing
  const [wc, setWc] = useState(null);

  // WalletConnect başlat
  useEffect(() => {
    let mounted = true;
    initWalletConnect().then(instance => {
      if (!mounted) return;
      setWc(instance);
      setSessions(instance.getActiveSessions());

      // Event listeners
      instance.on('session_proposal', (proposal) => {
        if (mounted) setPendingProposal(proposal);
      });

      instance.on('session_request', (requestEvent) => {
        if (mounted) setPendingRequest(requestEvent);
      });

      instance.on('session_delete', () => {
        if (mounted) setSessions(instance.getActiveSessions());
      });
    }).catch(e => {
      if (mounted) setError('WalletConnect başlatılamadı: ' + e.message);
    });
    return () => { mounted = false; };
  }, []);

  const handleConnect = async () => {
    if (!uri.trim()) { setError('URI girin'); return; }
    setConnecting(true); setError('');
    try {
      await connectWithUri(uri.trim(), walletData.addresses);
      setUri('');
      setStatus('connecting');
    } catch (e) {
      setError('Bağlantı hatası: ' + e.message);
    }
    setConnecting(false);
  };

  const handleApproveSession = async () => {
    if (!pendingProposal) return;
    try {
      await approveSession(pendingProposal, walletData.addresses);
      setSessions(wc.getActiveSessions());
      setPendingProposal(null);
      setStatus('connected');
    } catch (e) {
      setError('Oturum onaylanamadı: ' + e.message);
      setPendingProposal(null);
    }
  };

  const handleRejectSession = async () => {
    if (!pendingProposal) return;
    await rejectSession(pendingProposal);
    setPendingProposal(null);
    setStatus('idle');
  };

  const handleApproveRequest = async () => {
    if (!pendingRequest) return;
    setStatus('signing');
    try {
      const { params } = pendingRequest;
      const { request, chainId } = params;
      const chainIdNum = chainId ? parseInt(chainId.split(':')[1]) : 1;
      const result = await signEvmRequest(request.method, request.params, walletData.mnemonic, chainIdNum);
      await approveRequest(pendingRequest, result);
      setPendingRequest(null);
      setStatus('connected');
    } catch (e) {
      setError('İmzalama hatası: ' + e.message);
      await rejectRequest(pendingRequest);
      setPendingRequest(null);
      setStatus('connected');
    }
  };

  const handleRejectRequest = async () => {
    if (!pendingRequest) return;
    await rejectRequest(pendingRequest);
    setPendingRequest(null);
  };

  const handleDisconnect = async (topic) => {
    await disconnectSession(topic);
    setSessions(wc?.getActiveSessions() || {});
  };

  const sessionList = Object.values(sessions);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 4000, display: 'flex', alignItems: 'flex-end' }}
      onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        style={{ width: '100%', maxWidth: '480px', margin: '0 auto', background: 'var(--bg-main)', borderRadius: '28px 28px 0 0', padding: '24px 20px 40px', border: '1px solid var(--glass-border)', maxHeight: '85vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()}>

        {/* Handle */}
        <div style={{ width: '40px', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px', margin: '0 auto 20px' }} />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', background: 'rgba(99,102,241,0.15)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wifi size={20} color="var(--primary)" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontWeight: '900', fontSize: '1.1rem' }}>WalletConnect</h3>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>DApp'lere bağlan, imzala</div>
            </div>
          </div>
          <X size={22} onClick={onClose} style={{ cursor: 'pointer', color: 'var(--text-muted)' }} />
        </div>

        {/* Session Proposal Modal */}
        <AnimatePresence>
          {pendingProposal && (
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              style={{ background: 'rgba(99,102,241,0.08)', borderRadius: '20px', padding: '20px', border: '1px solid rgba(99,102,241,0.25)', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                {pendingProposal.params.proposer.metadata.icons?.[0] && (
                  <img src={pendingProposal.params.proposer.metadata.icons[0]} style={{ width: '44px', height: '44px', borderRadius: '12px' }} alt="" />
                )}
                <div>
                  <div style={{ fontWeight: '900', fontSize: '1rem' }}>{pendingProposal.params.proposer.metadata.name}</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{pendingProposal.params.proposer.metadata.url}</div>
                </div>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: 1.5 }}>
                Bu uygulama cüzdanınıza bağlanmak istiyor. Onaylarsanız adresinizi görebilir ve imzalama isteyebilir.
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={handleRejectSession}
                  style={{ flex: 1, padding: '13px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '14px', fontWeight: '900', fontSize: '0.85rem', cursor: 'pointer' }}>
                  Reddet
                </button>
                <button onClick={handleApproveSession}
                  style={{ flex: 1, padding: '13px', background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '14px', fontWeight: '900', fontSize: '0.85rem', cursor: 'pointer' }}>
                  Onayla
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Signing Request Modal */}
        <AnimatePresence>
          {pendingRequest && (
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              style={{ background: 'rgba(245,158,11,0.08)', borderRadius: '20px', padding: '20px', border: '1px solid rgba(245,158,11,0.25)', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <Shield size={22} color="#f59e0b" />
                <div style={{ fontWeight: '900', fontSize: '0.95rem' }}>İmzalama İsteği</div>
              </div>
              <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '12px', padding: '12px', marginBottom: '14px', fontSize: '0.72rem', color: 'var(--text-muted)', wordBreak: 'break-all', lineHeight: 1.5 }}>
                <div style={{ fontWeight: '700', color: '#f59e0b', marginBottom: '4px' }}>Method: {pendingRequest.params.request.method}</div>
                <div>{JSON.stringify(pendingRequest.params.request.params, null, 2).slice(0, 200)}...</div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={handleRejectRequest}
                  style={{ flex: 1, padding: '13px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '14px', fontWeight: '900', fontSize: '0.85rem', cursor: 'pointer' }}>
                  Reddet
                </button>
                <button onClick={handleApproveRequest}
                  style={{ flex: 1, padding: '13px', background: '#f59e0b', color: '#000', border: 'none', borderRadius: '14px', fontWeight: '900', fontSize: '0.85rem', cursor: 'pointer' }}>
                  {status === 'signing' ? 'İmzalanıyor...' : 'İmzala & Gönder'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* URI Input */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '700', display: 'block', marginBottom: '8px' }}>
            WALLETCONNECT URI YAPIŞTIIR
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input value={uri} onChange={e => setUri(e.target.value)}
              placeholder="wc:... (DApp'ten kopyala)"
              style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--glass-border)', borderRadius: '13px', padding: '12px 14px', color: '#fff', fontSize: '0.82rem', outline: 'none' }} />
            <button onClick={handleConnect} disabled={connecting || !uri.trim()}
              style={{ padding: '12px 16px', background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '13px', fontWeight: '900', fontSize: '0.82rem', cursor: 'pointer', opacity: (!uri.trim() || connecting) ? 0.5 : 1, flexShrink: 0 }}>
              {connecting ? '...' : 'Bağlan'}
            </button>
          </div>
          {error && <div style={{ marginTop: '8px', fontSize: '0.72rem', color: '#ef4444' }}>{error}</div>}
        </div>

        {/* Nasıl Kullanılır */}
        <div style={{ background: 'rgba(124,58,237,0.06)', borderRadius: '16px', padding: '14px 16px', border: '1px solid rgba(124,58,237,0.15)', marginBottom: '20px' }}>
          <div style={{ fontWeight: '900', fontSize: '0.78rem', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Zap size={14} color="var(--primary)" /> Nasıl Bağlanılır?
          </div>
          {[
            'Airdrop/DApp sitesine git',
            '"Connect Wallet" → "WalletConnect" seç',
            'QR kodu kopyala veya URI\'yi kopyala',
            'Buraya yapıştır ve "Bağlan"a bas',
            'Gelen onay isteğini onayla',
          ].map((step, i) => (
            <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', marginBottom: '6px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <span style={{ color: 'var(--primary)', fontWeight: '900', flexShrink: 0 }}>{i + 1}.</span>
              <span>{step}</span>
            </div>
          ))}
        </div>

        {/* Aktif Bağlantılar */}
        {sessionList.length > 0 && (
          <div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '700', marginBottom: '10px' }}>AKTİF BAĞLANTILAR ({sessionList.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {sessionList.map(session => (
                <div key={session.topic} style={{ background: 'var(--bg-card)', borderRadius: '14px', padding: '13px 14px', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {session.peer.metadata.icons?.[0] && (
                    <img src={session.peer.metadata.icons[0]} style={{ width: '32px', height: '32px', borderRadius: '10px', flexShrink: 0 }} alt="" />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: '900', fontSize: '0.85rem' }}>{session.peer.metadata.name}</div>
                    <div style={{ fontSize: '0.62rem', color: '#22c55e', marginTop: '2px' }}>● Bağlı</div>
                  </div>
                  <button onClick={() => handleDisconnect(session.topic)}
                    style={{ padding: '6px 12px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '9px', fontWeight: '700', fontSize: '0.68rem', cursor: 'pointer', flexShrink: 0 }}>
                    Kes
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {sessionList.length === 0 && !pendingProposal && (
          <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)' }}>
            <WifiOff size={36} style={{ opacity: 0.2, marginBottom: '10px' }} />
            <div style={{ fontSize: '0.8rem' }}>Henüz bağlı DApp yok</div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default WalletConnectPanel;
