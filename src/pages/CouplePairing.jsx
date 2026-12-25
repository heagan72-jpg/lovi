import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, Share2 } from 'lucide-react';
import { backendPairWithCode, subscribeToUserDoc, backendGetPartner } from '../services/supabase';
import { playCelebrateSound } from '../utils/soundEffects';
import EntryLayout from '../components/EntryLayout';

export default function CouplePairing({ user, onPairSuccess, onSkip }) {
  const [partnerCode, setPartnerCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [myCode, setMyCode] = useState(() => {
    return user?.coupleCode || user?.invite_code || '';
  });

  const hasPairedRef = useRef(false);
  const onPairSuccessRef = useRef(onPairSuccess);
  onPairSuccessRef.current = onPairSuccess;

  useEffect(() => {
    if (!myCode && user?.id) {
      try {
        const saved = JSON.parse(localStorage.getItem('lovi_user') || '{}');
        if (saved?.coupleCode) {
          setMyCode(saved.coupleCode);
        }
      } catch (e) {}
    }
  }, [user?.id, myCode]);

  // Active real-time listener: when partner pairs with this code from another phone/device, connect automatically!
  useEffect(() => {
    if (!user?.id) return;
    const unsub = subscribeToUserDoc(user.id, async (freshData) => {
      if (freshData?.coupleCode) {
        setMyCode(freshData.coupleCode);
      }
      if ((freshData?.coupleId || freshData?.partnerId) && !hasPairedRef.current) {
        hasPairedRef.current = true;
        try { playCelebrateSound(); } catch {}
        setSuccessMsg('Your partner just connected with you.');
        const partner = await backendGetPartner(freshData);
        setTimeout(() => {
          onPairSuccessRef.current?.({
            id: freshData.coupleId,
            code: freshData.coupleCode || 'LOVI-LINK',
            partner
          });
        }, 500);
      }
    });
    return () => unsub();
  }, [user?.id]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(myCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setErrorMsg('Your browser did not allow copying. Select the code and copy it by hand.');
    }
  };

  const handleShare = () => navigator.share({ title: 'Lovi', text: `Connect with me on Lovi. My code is ${myCode}`, url: window.location.origin }).catch(() => {});

  const handleConnect = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      // Takes a code or an email address
      const couple = await backendPairWithCode(user?.id || user?.email, partnerCode.trim());
      hasPairedRef.current = true;
      playCelebrateSound();
      setSuccessMsg('You two are connected.');
      setTimeout(() => onPairSuccess(couple), 800);
    } catch (err) {
      setErrorMsg(err.message || 'Could not connect. Check the code or email and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <EntryLayout title="Connect with your partner" intro="Only one of you needs to do this. Send your code, or enter theirs.">
      <div className="pair-ticket">
        <span className="field-label">Your code</span>
        <p className="pair-code">{myCode || 'Getting your code'}</p>
        <div className="pair-actions">
          <button type="button" className="home-btn" onClick={handleCopy} disabled={!myCode}>
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {copied ? 'Copied' : 'Copy'}
          </button>
          {typeof navigator.share === 'function' && (
            <button type="button" className="home-btn" onClick={handleShare} disabled={!myCode}><Share2 size={16} aria-hidden="true" /> Send it</button>
          )}
        </div>
      </div>

      <form className="entry-form" onSubmit={handleConnect}>
        <label className="field">
          <span className="field-label">Your partner's code or email</span>
          <input className="field-input" value={partnerCode} onChange={(e) => setPartnerCode(e.target.value)} required placeholder="LOVI-" autoCapitalize="none" autoComplete="off" spellCheck="false" aria-describedby="pair-hint" />
        </label>
        <p className="field-hint" id="pair-hint">With email, you both need to enter each other's address.</p>
        {errorMsg && <p className="entry-note is-error" role="alert">{errorMsg}</p>}
        {successMsg && <p className="entry-note" role="status">{successMsg}</p>}
        <button type="submit" className="home-btn home-btn-primary entry-submit" disabled={loading}>{loading ? 'Connecting' : 'Connect'}</button>
      </form>

      <p className="entry-foot"><button type="button" className="entry-link" onClick={onSkip}>Look around on my own first</button></p>
    </EntryLayout>
  );
}
