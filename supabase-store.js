/* Beauty Space — shared data via Supabase.
   Requires supabase-config.js and Supabase JS UMD loaded before this file.
   Uses localStorage only for client_id (per-browser identity for offer uses). */
(function () {
  'use strict';

  var CFG = window.BS_SUPABASE || {};
  var CLIENT_KEY = 'beautySpaceClientId';

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function getClientId() {
    try {
      var id = localStorage.getItem(CLIENT_KEY);
      if (!id) { id = uid(); localStorage.setItem(CLIENT_KEY, id); }
      return id;
    } catch (e) { return uid(); }
  }

  var client = null;
  if (window.supabase && CFG.url && CFG.key) {
    try { client = window.supabase.createClient(CFG.url, CFG.key); } catch (e) { client = null; }
  }

  function ok(res) { return res && !res.error; }

  async function fetchReviews() {
    if (!client) return { ok: false, data: [] };
    var res = await client.from('reviews').select('name,rating,master,text,date,created_at,status').eq('status', 'published').order('created_at', { ascending: false }).limit(200);
    if (!ok(res)) return { ok: false, data: [] };
    var data = (res.data || []).map(function (r) {
      return {
        name: r.name || '',
        rating: +r.rating || 5,
        master: r.master || '',
        text: r.text || '',
        date: r.date || String(r.created_at || '').slice(0, 10)
      };
    });
    return { ok: true, data: data };
  }

  async function addReview(review) {
    if (!client) return { ok: false, error: 'no-client' };
    var payload = {
      name: review.name,
      rating: Math.max(1, Math.min(5, +review.rating || 5)),
      master: review.master || '',
      text: review.text,
      date: review.date || new Date().toISOString().slice(0, 10),
      status: 'published'
    };
    var res = await client.from('reviews').insert(payload).select('id').single();
    return { ok: ok(res), error: res.error };
  }

  async function fetchOrders() {
    if (!client) return { ok: false, data: [] };
    var res = await client.from('orders').select('id,created_at,service,master,date,time,name,phone,comment,status').order('created_at', { ascending: false }).limit(500);
    if (!ok(res)) return { ok: false, data: [] };
    var data = (res.data || []).map(function (o) {
      return {
        id: o.id,
        createdAt: o.created_at,
        service: o.service,
        master: o.master,
        date: o.date,
        time: String(o.time || '').slice(0, 5),
        name: o.name || '',
        phone: o.phone || '',
        comment: o.comment || '',
        status: o.status || 'new'
      };
    });
    return { ok: true, data: data };
  }

  async function addOrder(order) {
    if (!client) return { ok: false, error: 'no-client' };
    var payload = {
      id: order.id,
      created_at: order.createdAt || new Date().toISOString(),
      service: order.service,
      master: order.master,
      date: order.date,
      time: order.time,
      name: order.name,
      phone: order.phone,
      comment: order.comment || '',
      status: order.status || 'new'
    };
    var res = await client.from('orders').insert(payload).select('id').single();
    if (res.error) {
      var msg = String(res.error.message || '').toLowerCase();
      var conflict = msg.indexOf('duplicate') >= 0 || msg.indexOf('unique') >= 0 || res.error.code === '23505';
      return { ok: false, error: res.error, conflict: conflict };
    }
    return { ok: true };
  }

  async function fetchOfferUses() {
    if (!client) return { ok: false, data: [] };
    var clientId = getClientId();
    var res = await client.from('offer_uses').select('offer_id').eq('client_id', clientId).limit(500);
    if (!ok(res)) return { ok: false, data: [] };
    return { ok: true, data: (res.data || []).map(function (r) { return r.offer_id; }) };
  }

  async function addOfferUse(offerId) {
    if (!client) return { ok: false, error: 'no-client' };
    var payload = { client_id: getClientId(), offer_id: String(offerId) };
    var res = await client.from('offer_uses').insert(payload).select('id').maybeSingle();
    if (res.error) {
      var msg = String(res.error.message || '').toLowerCase();
      if (msg.indexOf('duplicate') >= 0 || res.error.code === '23505') return { ok: true, duplicate: true };
      return { ok: false, error: res.error };
    }
    return { ok: true };
  }

  window.BSDB = {
    client: client,
    enabled: !!client,
    getClientId: getClientId,
    fetchReviews: fetchReviews,
    addReview: addReview,
    fetchOrders: fetchOrders,
    addOrder: addOrder,
    fetchOfferUses: fetchOfferUses,
    addOfferUse: addOfferUse
  };
})();
