import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { MessageSquare, Bell, BellRing, X, CheckCheck, ExternalLink, Volume2, ShieldCheck } from 'lucide-react';

export const WhatsAppNotifications: React.FC = () => {
  const { activeTenant, onlineLeads } = useStore();
  const tenantLeads = onlineLeads.filter(l => l.tenantId === activeTenant.id);

  const [isOpen, setIsOpen] = useState(false);
  const [latestToast, setLatestToast] = useState<any | null>(null);
  const [permissionState, setPermissionState] = useState<NotificationPermission>('default');

  // Keep track of previously seen lead count to trigger alerts
  const [lastLeadCount, setLastLeadCount] = useState(tenantLeads.length);

  // Play audio chime using Web Audio API
  const playChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // Audio autoplay policy fallback
    }
  };

  // Trigger device push notification
  const triggerNativeNotification = (lead: any) => {
    // 1. Audio chime
    playChime();

    // 2. Mobile vibration
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([200, 100, 200]);
      } catch {}
    }

    // 3. Native OS/Device Notification
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const title = `💎 New Order: ${lead.customerName}`;
        const options: NotificationOptions = {
          body: `${lead.type === 'order' ? '🛒 Online Order' : '📅 Visit Booking'}: ${lead.productTitle || 'Jewellery'} (${lead.phone})`,
          icon: activeTenant.logo || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=192&auto=format&fit=crop&q=80',
          badge: activeTenant.logo,
          tag: 'swarna-order-' + lead.id
        };
        new Notification(title, options);
      } catch (err) {
        console.warn('Native notification error:', err);
      }
    }
  };

  // Check initial notification permission
  useEffect(() => {
    if ('Notification' in window) {
      setPermissionState(Notification.permission);
    }
  }, []);

  const requestPushPermission = async () => {
    if (!('Notification' in window)) {
      alert("This browser does not support native push notifications.");
      return;
    }
    const perm = await Notification.requestPermission();
    setPermissionState(perm);
    if (perm === 'granted') {
      triggerNativeNotification({
        id: 'test-1',
        customerName: 'System Test Alert',
        type: 'order',
        productTitle: 'Device Push Notifications Enabled!',
        phone: activeTenant.phone,
        notes: 'You will now receive native device notifications for every new customer inquiry!'
      });
    }
  };

  // Trigger alert when a new lead is added
  useEffect(() => {
    if (tenantLeads.length > lastLeadCount) {
      const newLead = tenantLeads[0]; // Most recent lead
      setLatestToast(newLead);
      setLastLeadCount(tenantLeads.length);

      // Trigger native notification + chime
      triggerNativeNotification(newLead);

      // Auto-hide toast after 7 seconds
      const timer = setTimeout(() => {
        setLatestToast(null);
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [tenantLeads.length]);

  return (
    <>
      {/* WhatsApp Style Floating Notification Bell in ERP Header */}
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative bg-emerald-700 hover:bg-emerald-600 text-white p-2 rounded-xl shadow flex items-center gap-1.5 transition text-xs font-bold"
          title="WhatsApp-Style Live Order Alerts"
        >
          <MessageSquare className="w-4 h-4 fill-white" />
          <span className="hidden sm:inline">WhatsApp Alerts</span>
          {tenantLeads.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold animate-pulse">
              {tenantLeads.length}
            </span>
          )}
        </button>

        {/* Notification Drawer Dropdown */}
        {isOpen && (
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-emerald-600/30 z-50 overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-emerald-800 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                <span className="font-bold text-sm">WhatsApp Live Alerts</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-emerald-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Device Push Notification Banner */}
            <div className="bg-amber-50 p-3 border-b border-amber-200 flex items-center justify-between gap-2">
              <div className="text-[11px] text-amber-900 flex items-center gap-1.5">
                <BellRing className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  {permissionState === 'granted' 
                    ? 'Device Push Notifications: Active 🔔' 
                    : 'Turn on Device Push Notifications'}
                </span>
              </div>
              {permissionState !== 'granted' ? (
                <button
                  onClick={requestPushPermission}
                  className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg shadow shrink-0"
                >
                  Enable Push
                </button>
              ) : (
                <button
                  onClick={() => triggerNativeNotification({
                    id: 'test-' + Date.now(),
                    customerName: 'Test Notification',
                    type: 'order',
                    productTitle: '22K Gold Necklace',
                    phone: '+91 98390 12345',
                    notes: 'Native device push test working successfully!'
                  })}
                  className="text-amber-800 text-[10px] font-bold hover:underline shrink-0"
                >
                  Test Push
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 p-2">
              {tenantLeads.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No new WhatsApp orders or inquiries yet.
                </div>
              ) : (
                tenantLeads.map(lead => {
                  const waUrl = `https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}?text=` + encodeURIComponent(
                    `Hello *${lead.customerName}*,\nThank you for your order on *${activeTenant.name}* (${lead.productTitle || 'Jewellery'}). We are processing your request!`
                  );
                  return (
                    <div key={lead.id} className="p-3 hover:bg-emerald-50/50 rounded-2xl transition space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-xs flex items-center gap-1">
                          🟢 {lead.customerName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{lead.date}</span>
                      </div>
                      <div className="text-xs text-slate-700 font-semibold">
                        {lead.type === 'order' ? '🛒 WhatsApp Order:' : '📅 Visit Booking:'} {lead.productTitle || 'General Inquiry'}
                      </div>
                      <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl">
                        {lead.notes}
                      </div>
                      <div className="pt-1 flex justify-end">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Reply on WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* WhatsApp Style Floating Toast Notification (Bottom Right) */}
      {latestToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border-2 border-emerald-500 max-w-sm animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-start gap-3">
            <div className="bg-emerald-600 p-2 rounded-xl text-white shrink-0 mt-0.5">
              <MessageSquare className="w-5 h-5 fill-white" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400">💬 New WhatsApp-Style Order!</span>
                <button onClick={() => setLatestToast(null)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-sm font-extrabold text-white">{latestToast.customerName}</div>
              <div className="text-xs text-slate-300 line-clamp-1">{latestToast.productTitle || latestToast.notes}</div>
              <div className="pt-2">
                <a
                  href={`https://wa.me/${latestToast.phone.replace(/[^0-9]/g, '')}?text=` + encodeURIComponent(`Hello *${latestToast.customerName}*, we received your order!`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 shadow"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Open WhatsApp Chat
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
