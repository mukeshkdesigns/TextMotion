import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export default function SlideUpAd({ slot = '6745908570' }) {
  const adRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [unfilled, setUnfilled] = useState(false);

  const isLocalDev =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // Slide up gently after initial interaction or 2.5s idle
  useEffect(() => {
    if (isLocalDev || dismissed) return;

    let shown = false;
    function showDrawer() {
      if (shown) return;
      shown = true;
      setVisible(true);
    }

    const timer = setTimeout(showDrawer, 2500);
    return () => clearTimeout(timer);
  }, [isLocalDev, dismissed]);

  // Push manual AdSense slot once the drawer mounts/becomes visible
  useEffect(() => {
    if (isLocalDev || dismissed || !visible || !adRef.current) return;

    const el = adRef.current;
    let pushTimer;

    if (!el.getAttribute('data-adsbygoogle-status')) {
      pushTimer = setTimeout(() => {
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (err) {
          console.error('AdSense push error:', err);
        }
      }, 200);
    }

    // Auto-hide if AdSense marks this slot unfilled
    const observer = new MutationObserver(() => {
      if (el.getAttribute('data-ad-status') === 'unfilled') {
        setUnfilled(true);
      }
    });
    observer.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] });

    return () => {
      if (pushTimer) clearTimeout(pushTimer);
      observer.disconnect();
    };
  }, [isLocalDev, dismissed, visible, slot]);

  if (isLocalDev || dismissed || unfilled) {
    return null;
  }

  return (
    <aside
      className={`slideup-ad-dock${visible ? ' is-visible' : ''}`}
      aria-label="Sponsored advertisement"
    >
      <div className="slideup-ad-bar">
        <span className="slideup-ad-tag">Sponsored</span>
        <button
          type="button"
          className="slideup-ad-close"
          onClick={() => setDismissed(true)}
          title="Close ad"
          aria-label="Close advertisement"
        >
          <X size={13} />
        </button>
      </div>
      <div className="slideup-ad-slot">
        <ins
          ref={adRef}
          className="adsbygoogle"
          style={{ display: 'block', width: '100%', height: '90px' }}
          data-ad-client="ca-pub-5727264568055843"
          data-ad-slot={slot}
          data-ad-format="horizontal"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
