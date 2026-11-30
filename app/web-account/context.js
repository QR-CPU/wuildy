'use strict';

(() => {
  const { id, name, cinema } = window.mociAccount;
  if (!cinema) {
    const style = document.createElement('style');
    style.textContent = '[data-nav="cinema"], a[href="/#/cinema"] { display: none !important; }';
    document.head.append(style);
    const redirectCinema = () => {
      if (/^#\/cinema(?:$|[/?])/.test(location.hash)) history.replaceState(null, '', '#/');
    };
    redirectCinema();
    window.addEventListener('hashchange', redirectCinema);
  }
  const prefix = 'moci-account:' + id + ':';
  const scopedStorage = storage => {
    const keys = () => {
      const list = [];
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);
        if (key?.startsWith(prefix)) list.push(key.slice(prefix.length));
      }
      return list;
    };
    const methods = {
      getItem: key => storage.getItem(prefix + key),
      setItem: (key, value) => storage.setItem(prefix + key, value),
      removeItem: key => storage.removeItem(prefix + key),
      key: index => keys()[index] ?? null,
      clear: () => keys().forEach(key => storage.removeItem(prefix + key))
    };
    return new Proxy(Object.create(null), {
      get(_target, key) {
        if (key === 'length') return keys().length;
        if (Object.hasOwn(methods, key)) return methods[key];
        return typeof key === 'string' ? methods.getItem(key) ?? undefined : undefined;
      },
      set(_target, key, value) { methods.setItem(key, value); return true; },
      deleteProperty(_target, key) { methods.removeItem(key); return true; },
      ownKeys: keys,
      getOwnPropertyDescriptor(_target, key) {
        const value = methods.getItem(key);
        return value == null ? undefined : { enumerable: true, configurable: true, writable: true, value };
      }
    });
  };
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      Object.defineProperty(window, name, { value: scopedStorage(window[name]) });
    } catch { /* Browsers can disable storage. */ }
  }

  const fetcher = window.fetch.bind(window);
  window.fetch = async (resource, options) => {
    const url = new URL(resource instanceof Request ? resource.url : resource, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return fetcher(resource, options);
    const headers = new Headers(options?.headers ?? (resource instanceof Request ? resource.headers : undefined));
    headers.set('X-WordMaster-Scope', id);
    const result = await fetcher(resource, { ...options, headers });
    if (result.status === 401) window.top.location.replace('/account');
    return result;
  };

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('header.topbar');
    const stats = header?.querySelector('.topbar-stats');
    if (!stats || window !== window.top) return;
    const style = document.createElement('style');
    style.textContent = `
      .moci-account-actions { display: flex; align-items: center; justify-self: end; gap: 14px; }
      .moci-account-actions .stat { white-space: nowrap; }
      .moci-account-menu { position: relative; flex: none; }
      .moci-account-menu summary {
        display: grid; place-items: center; min-width: 44px; min-height: 44px;
        padding: 0 9px; border-radius: 7px; cursor: pointer; list-style: none;
      }
      .moci-account-menu summary::-webkit-details-marker { display: none; }
      .moci-account-menu summary:hover, .moci-account-menu[open] summary { background: #8a7b6720; }
      .moci-account-menu form {
        position: absolute; inset: calc(100% + 6px) 0 auto auto; min-width: 130px;
        margin: 0; padding: 5px; border: 1px solid #ded5c4; border-radius: 9px;
        color: #302921; background: #faf6ed; box-shadow: 0 10px 25px #241a1620;
      }
      .moci-account-menu button {
        width: 100%; min-height: 44px; border: 0; border-radius: 5px;
        background: transparent; color: inherit; font: inherit; cursor: pointer;
      }
      .moci-account-menu button:hover { background: #eee5d7; }
      html:not(.is-android-app) body:has(.moci-account-menu) #desktopPlanModal { z-index: 130; }
    `;
    document.head.append(style);
    const actions = document.createElement('div');
    actions.className = 'moci-account-actions';
    const menu = document.createElement('details');
    menu.className = 'moci-account-menu';
    const summary = document.createElement('summary');
    summary.textContent = '账号';
    summary.title = name;
    const form = document.createElement('form');
    form.action = '/api/account/logout';
    form.method = 'post';
    const scope = document.createElement('input');
    scope.type = 'hidden';
    scope.name = 'scope';
    scope.value = id;
    const button = document.createElement('button');
    button.type = 'submit';
    button.textContent = '退出登录';
    form.append(scope, button);
    menu.append(summary, form);
    stats.replaceWith(actions);
    actions.append(stats, menu);
    document.addEventListener('click', event => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    menu.addEventListener('keydown', event => {
      if (menu.open && event.key === 'Escape') {
        menu.open = false;
        summary.focus();
      }
    });
  });
})();
