/* Public educational page count, intentionally no native/app/auth tracking. */
(() => {
  'use strict';
  const cfg = window.TECH_PUBLIC_ANALYTICS_CONFIG;
  const control = document.getElementById('analytics-pref');
  const status = document.getElementById('analytics-status');
  const key = 'tech-public-analytics-optout-v1';
  let optedOut = false, started = false, sent = false;
  try { optedOut = localStorage.getItem(key) === '1'; } catch (_) {}
  const privacy = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1';
  const host = 'tech.robertjmonzingo.com';
  const path = location.pathname;
  const configured = Boolean(cfg && /^phc_[A-Za-z0-9]+$/.test(cfg.token || '') && ['https://us.i.posthog.com','https://eu.i.posthog.com'].includes(cfg.host));
  const permitted = configured && location.protocol === 'https:' && location.hostname === host && location.search === '' && location.hash === '' && document.querySelector('meta[name="tech-public-analytics-path"]')?.content === path && /^\/(?:learn|videos|watch)(?:\/[A-Za-z0-9_-]+)?\/$|^\/(?:learn|videos)\/$/.test(path);
  const allowed = () => Boolean(permitted && !privacy() && !optedOut);
  const refresh = () => { if (!control || !status) return; control.disabled = !permitted || privacy(); control.setAttribute('aria-pressed', String(optedOut || privacy())); control.textContent = allowed() ? 'Turn page counts off' : 'Turn page counts on'; status.textContent = !permitted ? 'Page counts unavailable.' : privacy() ? 'Browser privacy signal: page counts off.' : optedOut ? 'Page counts off on this device.' : 'Anonymous page count enabled.'; };
  function sanitize(e) { if (!allowed() || e?.event !== '$pageview' || e.properties?.distinct_id !== '$posthog_cookieless' || e.properties?.$cookieless_mode !== true) return null; return {event:'$pageview',uuid:e.uuid,timestamp:e.timestamp,properties:{distinct_id:'$posthog_cookieless',$cookieless_mode:true,$process_person_profile:false,$current_url:'https://'+host+path,$host:host,$pathname:path,$geoip_disable:true,token:cfg.token}}; }
  function load() { if (!allowed() || started) return; started = true; const script=document.createElement('script'); script.async=true;script.crossOrigin='anonymous';script.referrerPolicy='no-referrer';script.src=cfg.host.replace('.i.posthog.com','-assets.i.posthog.com')+'/static/1/array.js';const ph=window.posthog=window.posthog||[];ph._i=ph._i||[];ph.__SV=1;ph._i.push([cfg.token,{api_host:cfg.host,defaults:'2026-08-30',cookieless_mode:'always',persistence:'memory',disable_persistence:true,cross_subdomain_cookie:false,person_profiles:'never',capture_pageview:false,capture_pageleave:false,autocapture:false,capture_performance:false,capture_exceptions:false,disable_session_recording:true,enable_recording_console_log:false,capture_heatmaps:false,capture_dead_clicks:false,rageclick:false,disable_surveys:true,disable_conversations:true,disable_web_experiments:true,disable_external_dependency_loading:true,disableDeviceModel:true,advanced_disable_flags:true,advanced_disable_feature_flags:true,internal_or_test_user_hostname:null,mask_all_text:true,mask_all_element_attributes:true,disable_capture_url_hashes:true,disable_scroll_properties:true,capture_webmcp:false,respect_dnt:true,request_batching:false,before_send:sanitize,loaded:instance=>{if(allowed()&&!sent){sent=true;instance.capture('$pageview');}}},'posthog']);document.head.appendChild(script); }
  control?.addEventListener('click',()=>{if(!permitted||privacy())return; optedOut=!optedOut;try{localStorage.setItem(key,optedOut?'1':'0');}catch(_){}refresh();if(!optedOut)load();}); refresh(); if(allowed())load();
})();
