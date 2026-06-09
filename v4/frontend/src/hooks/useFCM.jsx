// src/hooks/useFCM.jsx
// Grouped foreground notifications — mirip WA, 1 toast merangkum semua notif baru
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { messaging, getToken, onMessage } from '../firebaseClient';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Bell, X } from 'lucide-react';

const VAPID_KEY = 'BEq07VU6lTu1ke2KClKQlTClCY_iNFW-W9iq7yftdhXsNLi6_21BMNo4owa8HLBlvVtxqpq4WagH5feub9Ep1Hs';

export const useFCM = (user) => {
  const [permission, setPermission] = useState(null);
  const [fcmToken, setFcmToken] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Queue untuk grouped foreground notifications
  const pendingRef  = useRef([]);   // antrian pesan belum ditampilkan
  const toastIdRef  = useRef(null); // ID toast aktif (grouped)
  const timerRef    = useRef(null); // debounce timer

  const saveTokenToServer = async (token) => {
    try {
      await api.post('/fcm/save', { token });
    } catch (error) {
      console.error('Failed to save token:', error);
    }
  };

  const deleteToken = useCallback(async () => {
    if (!fcmToken) return;
    try {
      await api.delete('/fcm/delete', { data: { token: fcmToken } });
    } catch (error) {
      console.error('Failed to delete token:', error);
    }
  }, [fcmToken]);

  const requestPermissionAndToken = useCallback(async () => {
    if (!user) return false;
    setIsLoading(true);
    try {
      const permissionState = await Notification.requestPermission();
      setPermission(permissionState);
      if (permissionState !== 'granted') {
        toast.error('Izin notifikasi ditolak');
        return false;
      }
      const registration = await navigator.serviceWorker.ready;
      const currentToken = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: registration,
      });
      if (currentToken) {
        setFcmToken(currentToken);
        await saveTokenToServer(currentToken);
        toast.success('Notifikasi diaktifkan');
        return true;
      } else {
        toast.error('Gagal mendapatkan token FCM');
        return false;
      }
    } catch (error) {
      console.error('Error requesting FCM token:', error);
      toast.error('Gagal mengaktifkan notifikasi');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const getExistingToken = useCallback(async () => {
    if (!user) return;
    try {
      const permissionState = Notification.permission;
      setPermission(permissionState);
      if (permissionState === 'granted') {
        const registration = await navigator.serviceWorker.ready;
        const currentToken = await getToken(messaging, {
          vapidKey: VAPID_KEY,
          serviceWorkerRegistration: registration,
        });
        if (currentToken) {
          setFcmToken(currentToken);
          await saveTokenToServer(currentToken);
        }
      }
    } catch (error) {
      console.error('Error getting existing token:', error);
    }
  }, [user]);

  /**
   * showGroupedToast — tampilkan satu toast yang merangkum semua notif pending
   * Mirip WhatsApp: "R-Ticket · 3 notifikasi baru" → klik buka semua
   */
  const showGroupedToast = useCallback(() => {
    const items = [...pendingRef.current];
    pendingRef.current = [];

    // Dismiss toast sebelumnya
    if (toastIdRef.current) {
      toast.dismiss(toastIdRef.current);
      toastIdRef.current = null;
    }

    if (items.length === 0) return;

    const isSingle = items.length === 1;
    const first    = items[0];

    const handleOpen = (tId) => {
      toast.dismiss(tId);
      toastIdRef.current = null;
      if (isSingle && first.data?.ticket_id) {
        window.location.href = `/tickets/${first.data.ticket_id}`;
      } else {
        window.location.href = '/notifications';
      }
    };

    const id = toast.custom((t) => (
      <div
        className="ios-notif-toast"
        style={{
          cursor: 'pointer',
          opacity: t.visible ? 1 : 0,
          transition: 'opacity .2s',
          maxWidth: 360,
        }}
        onClick={() => handleOpen(t.id)}
      >
        <div className="ios-notif-icon" style={{ background: 'var(--fill-blue)', color: 'var(--ios-blue)', flexShrink: 0 }}>
          <Bell size={18} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          {isSingle ? (
            <>
              <div className="ios-notif-title">{first.title}</div>
              {first.body && <div className="ios-notif-body">{first.body}</div>}
            </>
          ) : (
            <>
              <div className="ios-notif-title" style={{ display:'flex', alignItems:'center', gap:6 }}>
                <span>IT Helpdesk R-Ticket</span>
                <span style={{
                  background:'var(--ios-blue)', color:'#fff',
                  borderRadius:'var(--r-full)', fontSize:'.6rem', fontWeight:800,
                  padding:'1px 6px', letterSpacing:'.02em',
                }}>
                  {items.length}
                </span>
              </div>
              {/* Tampilkan max 3 preview */}
              {items.slice(0, 3).map((item, i) => (
                <div key={i} className="ios-notif-body" style={{ marginTop: i===0 ? 2 : 0, opacity: 1 - i*0.2 }}>
                  <b>{item.title}:</b> {item.body}
                </div>
              ))}
              {items.length > 3 && (
                <div style={{ fontSize:'.7rem', color:'var(--label-3)', marginTop:2 }}>
                  +{items.length - 3} notifikasi lainnya
                </div>
              )}
              <div style={{ fontSize:'.72rem', color:'var(--ios-blue)', fontWeight:600, marginTop:4 }}>
                Tap untuk buka semua →
              </div>
            </>
          )}
          <div className="ios-notif-time">sekarang</div>
        </div>
        {/* Close button */}
        <button
          onClick={(e) => { e.stopPropagation(); toast.dismiss(t.id); toastIdRef.current=null; }}
          style={{ background:'none', border:'none', cursor:'pointer', color:'var(--label-3)', padding:4, flexShrink:0, borderRadius:6 }}
        >
          <X size={13}/>
        </button>
      </div>
    ), {
      duration: isSingle ? 5000 : 8000, // grouped lebih lama
      position: 'top-right',
    });

    toastIdRef.current = id;
  }, []);

  /**
   * setupForegroundListener — intercept foreground messages, queue & debounce
   */
  const setupForegroundListener = useCallback(() => {
    if (!messaging) return;
    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('Foreground message:', payload);
      const { title, body } = payload.notification || {};

      // Tambahkan ke antrian
      pendingRef.current.push({
        title: title || 'R-Ticket',
        body:  body  || '',
        data:  payload.data || {},
        ts:    Date.now(),
      });

      // Debounce: tunggu 500ms untuk kumpulkan notif bersamaan (batching)
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        showGroupedToast();
      }, 500);
    });
    return unsubscribe;
  }, [showGroupedToast]);

  /**
   * Listen to SW postMessage for navigation (when user taps grouped notification)
   */
  useEffect(() => {
    if (!navigator.serviceWorker) return;
    const handler = (event) => {
      if (event.data?.type === 'NAVIGATE') {
        window.location.href = event.data.url;
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, []);

  useEffect(() => {
    if (user) {
      getExistingToken();
      const unsubscribe = setupForegroundListener();
      return () => {
        if (unsubscribe) unsubscribe();
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }
  }, [user, getExistingToken, setupForegroundListener]);

  return {
    permission,
    fcmToken,
    isLoading,
    requestPermissionAndToken,
    deleteToken,
  };
};