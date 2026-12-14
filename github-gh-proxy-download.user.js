// ==UserScript==
// @name         GitHub 下载加速（gh-proxy）
// @name:en      GitHub Download Accelerator (gh-proxy)
// @namespace    gh-proxy-download-accelerator
// @icon         https://gh-proxy.com/favicon.svg
// @author       muedsa
// @homepage     https://github.com/muedsa/gh-proxy-download-accelerator
// @version      1.0.0
// @description  在 GitHub Release 资产、Actions 产物、源码归档、Raw 文件等下载入口旁添加 gh-proxy 加速按钮，支持批量复制、自定义代理前缀与深色模式。
// @license      MIT
// @match        https://github.com/*
// @match        https://gist.github.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @grant        GM_addStyle
// @run-at       document-idle
// @noframes
// @updateURL    https://raw.githubusercontent.com/muedsa/gh-proxy-download-accelerator/main/github-gh-proxy-download.user.js
// @downloadURL  https://raw.githubusercontent.com/muedsa/gh-proxy-download-accelerator/main/github-gh-proxy-download.user.js
// ==/UserScript==

(() => {
	"use strict";

	const LOG_PREFIX = "[gh-proxy]";

	try {
		if (window.__ghpProxyLoaded) return;
		window.__ghpProxyLoaded = true;
	} catch (_) {
		// 某些沙箱下 window 可能是不可扩展的代理对象，忽略即可。
	}

	const DEFAULTS = Object.freeze({
		enabled: true,
		batch: true,
		action: "open",
		prefix: "https://gh-proxy.com/",
	});

	const SETTINGS_KEY = "ghp.settings.v1";

	const KIND = Object.freeze({
		release: { name: "Release", tip: "Release 资产" },
		archive: { name: "源码", tip: "源码归档包" },
		artifact: { name: "Actions", tip: "Actions 构建产物" },
		raw: { name: "Raw", tip: "Raw 原始文件" },
		patch: { name: "补丁", tip: "Patch / Diff 补丁" },
		gist: { name: "Gist", tip: "Gist 原始文件" },
	});

	const ICON =
		'<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">' +
		'<path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"></path>' +
		'<path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z"></path>' +
		"</svg>";

	const EXTERNAL_ICON =
		'<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">' +
		'<path d="M3.75 2h3.5a.75.75 0 0 1 0 1.5h-3.5a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-3.5a.75.75 0 0 1 1.5 0v3.5A1.75 1.75 0 0 1 12.25 14h-8.5A1.75 1.75 0 0 1 2 12.25v-8.5C2 2.784 2.784 2 3.75 2Z"></path>' +
		'<path d="M10.25 1h4.75a.75.75 0 0 1 .75.75v4.75a.75.75 0 0 1-1.5 0V3.56L9.28 8.53a.75.75 0 0 1-1.06-1.06l4.97-4.97h-2.94a.75.75 0 0 1 0-1.5Z"></path>' +
		"</svg>";

	const GEAR_ICON =
		'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">' +
		'<path d="M8 4.754a3.246 3.246 0 1 0 0 6.492 3.246 3.246 0 0 0 0-6.492ZM5.754 8a2.246 2.246 0 1 1 4.492 0 2.246 2.246 0 0 1-4.492 0Z"></path>' +
		'<path d="M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 0 1-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 0 1-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 0 1 .52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 0 1 1.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 0 1 1.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 0 1 .52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 0 1-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 0 1-1.255-.52l-.094-.319Zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 0 0 2.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 0 0 1.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 0 0-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 0 0-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 0 0-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 0 0 1.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 0 0 3.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 0 0 2.692-1.115l.094-.319Z"></path>' +
		"</svg>";

	const CSS = `
    .ghp-ui,
    .ghp-ui * {
      box-sizing: border-box;
    }

    .ghp-proxy-btn {
      display: inline-flex;
      align-items: center;
      align-self: center;
      justify-content: center;
      gap: 3px;
      flex: 0 0 auto;
      height: 20px;
      margin-left: 6px;
      padding: 0 6px;
      border: 1px solid var(--borderColor-muted, #d8dee4);
      border-radius: 999px;
      background: var(--bgColor-muted, #f6f8fa);
      color: var(--fgColor-accent, #0969da);
      font: 500 11px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      white-space: nowrap;
      text-decoration: none !important;
      vertical-align: middle;
      cursor: pointer;
      transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    }

    .ghp-proxy-btn:hover {
      border-color: var(--borderColor-accent-muted, #54aeff);
      background: var(--bgColor-accent-muted, #ddf4ff);
      color: var(--fgColor-accent, #0969da);
      text-decoration: none !important;
    }

    .ghp-proxy-btn:focus-visible {
      outline: 2px solid var(--fgColor-accent, #0969da);
      outline-offset: 1px;
    }

    .ghp-proxy-btn svg {
      flex: none;
      width: 12px;
      height: 12px;
      fill: currentColor;
    }

    .ghp-proxy-btn-text {
      line-height: 1;
    }

    .ghp-proxy-menu-item {
      display: flex !important;
      align-items: center;
      gap: 6px;
      color: var(--fgColor-accent, #0969da);
      text-decoration: none !important;
      white-space: nowrap;
    }

    .ghp-proxy-menu-item:hover {
      text-decoration: none !important;
    }

    .ghp-proxy-menu-item svg {
      flex: none;
      width: 12px;
      height: 12px;
      fill: currentColor;
    }

    .ghp-proxy-menu-item-text {
      line-height: 1.2;
    }

    .ghp-fab {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 2147482000;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 34px;
      padding: 0 12px;
      border: 1px solid var(--borderColor-default, #d0d7de);
      border-radius: 999px;
      background: var(--bgColor-default, #ffffff);
      color: var(--fgColor-default, #1f2328);
      box-shadow: 0 8px 24px rgba(140, 149, 159, 0.25);
      font: 600 12px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      cursor: pointer;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }

    .ghp-fab:hover {
      transform: translateY(-1px);
      box-shadow: 0 12px 28px rgba(140, 149, 159, 0.35);
    }

    .ghp-fab:focus-visible {
      outline: 2px solid var(--fgColor-accent, #0969da);
      outline-offset: 2px;
    }

    .ghp-fab svg {
      width: 15px;
      height: 15px;
      fill: currentColor;
    }

    .ghp-fab-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--fgColor-accent, #0969da);
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      line-height: 1;
    }

    .ghp-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483000;
      display: flex;
      align-items: flex-end;
      justify-content: flex-end;
      padding: 18px;
      background: rgba(31, 35, 40, 0.42);
    }

    .ghp-overlay-center {
      align-items: center;
      justify-content: center;
    }

    .ghp-panel {
      display: flex;
      flex-direction: column;
      width: min(520px, calc(100vw - 36px));
      max-height: min(76vh, 680px);
      border: 1px solid var(--borderColor-default, #d0d7de);
      border-radius: 12px;
      background: var(--bgColor-default, #ffffff);
      color: var(--fgColor-default, #1f2328);
      box-shadow: 0 16px 48px rgba(31, 35, 40, 0.28);
      font: 400 12px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      overflow: hidden;
    }

    .ghp-panel:focus {
      outline: none;
    }

    .ghp-panel button,
    .ghp-panel input,
    .ghp-panel select {
      font-family: inherit;
    }

    .ghp-panel-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 16px 10px;
      border-bottom: 1px solid var(--borderColor-muted, #d8dee4);
    }

    .ghp-panel-title {
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
    }

    .ghp-panel-sub {
      margin-top: 2px;
      color: var(--fgColor-muted, #59636e);
      font-size: 11px;
      line-height: 16px;
    }

    .ghp-panel-head-actions {
      display: flex;
      align-items: center;
      gap: 2px;
      margin-top: -3px;
      margin-right: -4px;
    }

    .ghp-icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--fgColor-muted, #59636e);
      font: 400 20px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      cursor: pointer;
    }

    .ghp-icon-btn:hover {
      background: var(--bgColor-muted, #f6f8fa);
      color: var(--fgColor-default, #1f2328);
    }

    .ghp-icon-btn:focus-visible {
      outline: 2px solid var(--fgColor-accent, #0969da);
      outline-offset: -1px;
    }

    .ghp-icon-btn svg {
      width: 16px;
      height: 16px;
      fill: currentColor;
    }

    .ghp-panel-list {
      flex: 1 1 auto;
      min-height: 80px;
      padding: 6px;
      overflow: auto;
    }

    .ghp-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 8px;
      border-radius: 6px;
      cursor: pointer;
    }

    .ghp-row:hover {
      background: var(--bgColor-muted, #f6f8fa);
    }

    .ghp-row-check {
      flex: none;
      width: 14px;
      height: 14px;
      margin: 0;
      accent-color: var(--fgColor-accent, #0969da);
      cursor: pointer;
    }

    .ghp-row-name {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12px;
    }

    .ghp-kind {
      flex: none;
      padding: 0 6px;
      border: 1px solid var(--borderColor-muted, #d8dee4);
      border-radius: 999px;
      color: var(--fgColor-muted, #59636e);
      font-size: 10px;
      line-height: 16px;
    }

    .ghp-row-open {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 6px;
      color: var(--fgColor-muted, #59636e);
      text-decoration: none !important;
    }

    .ghp-row-open:hover {
      background: var(--bgColor-accent-muted, #ddf4ff);
      color: var(--fgColor-accent, #0969da);
      text-decoration: none !important;
    }

    .ghp-row-open svg {
      width: 12px;
      height: 12px;
      fill: currentColor;
    }

    .ghp-panel-foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding: 10px 14px 12px;
      border-top: 1px solid var(--borderColor-muted, #d8dee4);
      background: var(--bgColor-muted, #f6f8fa);
    }

    .ghp-panel-foot .ghp-spacer {
      flex: 1 1 auto;
    }

    .ghp-selected {
      color: var(--fgColor-muted, #59636e);
      font-size: 11px;
    }

    .ghp-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 28px;
      padding: 0 10px;
      border: 1px solid var(--borderColor-default, #d0d7de);
      border-radius: 6px;
      background: var(--bgColor-default, #ffffff);
      color: var(--fgColor-default, #1f2328);
      font-size: 12px;
      font-weight: 500;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
    }

    .ghp-btn:hover {
      background: var(--bgColor-muted, #f6f8fa);
    }

    .ghp-btn:focus-visible {
      outline: 2px solid var(--fgColor-accent, #0969da);
      outline-offset: 1px;
    }

    .ghp-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .ghp-btn-primary {
      border-color: var(--button-primary-borderColor-rest, rgba(31, 35, 40, 0.15));
      background: var(--button-primary-bgColor-rest, #1f883d);
      color: var(--button-primary-fgColor-rest, #ffffff);
    }

    .ghp-btn-primary:hover:not(:disabled) {
      background: var(--button-primary-bgColor-hover, #1a7f37);
    }

    .ghp-settings {
      width: min(480px, calc(100vw - 36px));
      max-height: min(84vh, 720px);
    }

    .ghp-settings-body {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 16px;
      overflow: auto;
    }

    .ghp-field {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      color: var(--fgColor-default, #1f2328);
      font-size: 12px;
      line-height: 18px;
      cursor: pointer;
    }

    .ghp-field input[type="checkbox"] {
      flex: none;
      width: 14px;
      height: 14px;
      margin: 2px 0 0;
      accent-color: var(--fgColor-accent, #0969da);
      cursor: pointer;
    }

    .ghp-field-col {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .ghp-field-label {
      font-size: 12px;
      font-weight: 600;
    }

    .ghp-input {
      width: 100%;
      height: 30px;
      padding: 0 8px;
      border: 1px solid var(--borderColor-default, #d0d7de);
      border-radius: 6px;
      background: var(--bgColor-default, #ffffff);
      color: var(--fgColor-default, #1f2328);
      font-size: 12px;
    }

    .ghp-input:focus {
      border-color: transparent;
      outline: 2px solid var(--fgColor-accent, #0969da);
      outline-offset: -1px;
    }

    .ghp-hint {
      margin: 0;
      color: var(--fgColor-muted, #59636e);
      font-size: 11px;
      line-height: 1.55;
    }

    .ghp-error {
      display: none;
      margin: 0;
      color: var(--fgColor-danger, #cf222e);
      font-size: 12px;
      line-height: 1.5;
    }

    .ghp-error-show {
      display: block;
    }

    .ghp-settings .ghp-panel-foot {
      justify-content: flex-end;
    }

    .ghp-toast {
      position: fixed;
      left: 50%;
      bottom: 28px;
      z-index: 2147483001;
      max-width: min(90vw, 480px);
      padding: 8px 14px;
      border-radius: 6px;
      background: var(--fgColor-default, #1f2328);
      color: var(--bgColor-default, #ffffff);
      box-shadow: 0 8px 24px rgba(31, 35, 40, 0.28);
      font: 500 12px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      opacity: 0;
      pointer-events: none;
      transform: translate(-50%, 10px);
      transition: opacity 0.16s ease, transform 0.16s ease;
    }

    .ghp-toast-show {
      opacity: 1;
      transform: translate(-50%, 0);
    }

    .ghp-toast[data-kind="success"] {
      background: var(--bgColor-success-emphasis, #1f883d);
      color: #ffffff;
    }

    .ghp-toast[data-kind="error"] {
      background: var(--bgColor-danger-emphasis, #cf222e);
      color: #ffffff;
    }

    @media (max-width: 640px) {
      .ghp-overlay {
        align-items: flex-end;
        padding: 0;
      }

      .ghp-overlay-center {
        align-items: flex-end;
      }

      .ghp-panel,
      .ghp-settings {
        width: 100%;
        max-height: 84vh;
        border-right: 0;
        border-bottom: 0;
        border-left: 0;
        border-radius: 12px 12px 0 0;
      }

      .ghp-fab {
        right: 12px;
        bottom: 12px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .ghp-proxy-btn,
      .ghp-fab,
      .ghp-toast {
        transition: none;
      }
    }

    @media print {
      .ghp-proxy-btn,
      .ghp-proxy-menu-item,
      .ghp-fab,
      .ghp-overlay,
      .ghp-toast {
        display: none !important;
      }
    }
  `;

	// ---------------------------------------------------------------------------
	// 设置
	// ---------------------------------------------------------------------------

	function readRawSetting(key, fallback) {
		try {
			if (typeof GM_getValue === "function") return GM_getValue(key, fallback);
			const value = window.localStorage.getItem(key);
			return value === null ? fallback : value;
		} catch (err) {
			console.warn(LOG_PREFIX, "读取设置失败", err);
			return fallback;
		}
	}

	function writeRawSetting(key, value) {
		try {
			if (typeof GM_setValue === "function") {
				GM_setValue(key, value);
			} else {
				window.localStorage.setItem(key, value);
			}
			return true;
		} catch (err) {
			console.warn(LOG_PREFIX, "保存设置失败", err);
			return false;
		}
	}

	function normalizePrefix(value) {
		if (typeof value !== "string") return null;
		let text = value.trim();
		if (!text) return null;
		if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
			text = `https://${text.replace(/^\/+/, "")}`;
		}
		let url;
		try {
			url = new URL(text);
		} catch (_) {
			return null;
		}
		if (url.protocol !== "https:" && url.protocol !== "http:") return null;
		if (url.search || url.hash || url.username || url.password) return null;
		const path = url.pathname.replace(/\/+$/, "");
		return `${url.origin}${path}/`;
	}

	function normalizeSettings(input) {
		const source = input && typeof input === "object" ? input : {};
		return {
			enabled: source.enabled !== false,
			batch: source.batch !== false,
			action: source.action === "copy" ? "copy" : "open",
			prefix: normalizePrefix(source.prefix) || DEFAULTS.prefix,
		};
	}

	function loadSettings() {
		let stored = readRawSetting(SETTINGS_KEY, null);
		if (typeof stored === "string") {
			try {
				stored = JSON.parse(stored);
			} catch (_) {
				stored = null;
			}
		}
		return normalizeSettings({
			...DEFAULTS,
			...(stored && typeof stored === "object" ? stored : {}),
		});
	}

	function persistSettings() {
		return writeRawSetting(SETTINGS_KEY, JSON.stringify(settings));
	}

	let settings = loadSettings();

	// ---------------------------------------------------------------------------
	// 页面状态
	// ---------------------------------------------------------------------------

	let observer = null;
	let scanTimer = 0;
	let toastEl = null;
	let toastTimer = 0;
	let fab = null;
	let panel = null;
	let panelLinks = [];
	let panelSelected = new Set();
	let panelSignature = "";
	let settingsDialog = null;
	let stylesInjected = false;
	let menusRegistered = false;
	let idSequence = 0;

	// ---------------------------------------------------------------------------
	// 小工具
	// ---------------------------------------------------------------------------

	function makeEl(tag, className, text) {
		const node = document.createElement(tag);
		if (className) node.className = className;
		if (text !== undefined) node.textContent = text;
		return node;
	}

	function nextId() {
		idSequence += 1;
		return `ghp-${Date.now().toString(36)}-${idSequence}`;
	}

	function truncate(text, maxLength) {
		return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
	}

	function toast(message, kind = "info") {
		if (!document.body) return;
		if (!toastEl || !toastEl.isConnected) {
			toastEl = makeEl("div", "ghp-toast ghp-ui", "");
			toastEl.setAttribute("role", "status");
			toastEl.setAttribute("aria-live", "polite");
			document.body.appendChild(toastEl);
		}
		toastEl.textContent = message;
		toastEl.dataset.kind = kind;
		toastEl.classList.remove("ghp-toast-show");
		// 强制重排，让连续复制时也能重新播放过渡动画。
		void toastEl.offsetWidth;
		toastEl.classList.add("ghp-toast-show");
		clearTimeout(toastTimer);
		toastTimer = window.setTimeout(() => {
			if (toastEl) toastEl.classList.remove("ghp-toast-show");
		}, 2600);
	}

	async function copyText(text) {
		try {
			if (typeof GM_setClipboard === "function") {
				GM_setClipboard(text, "text");
				return true;
			}
		} catch (err) {
			console.warn(LOG_PREFIX, "GM_setClipboard 失败", err);
		}

		try {
			if (navigator.clipboard && window.isSecureContext) {
				await navigator.clipboard.writeText(text);
				return true;
			}
		} catch (_) {
			// 继续尝试 execCommand。
		}

		try {
			const textarea = document.createElement("textarea");
			textarea.value = text;
			textarea.setAttribute("readonly", "readonly");
			textarea.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
			document.body.appendChild(textarea);
			textarea.select();
			const ok = document.execCommand("copy");
			textarea.remove();
			return ok;
		} catch (_) {
			return false;
		}
	}

	async function copyAndToast(text, what = "代理链接", count = 0) {
		const ok = await copyText(text);
		if (!ok) {
			toast("复制失败，请手动复制链接", "error");
			return;
		}
		if (count > 1) {
			toast(`已复制 ${count} 条${what}`, "success");
		} else {
			toast(`已复制${what}`, "success");
		}
	}

	function injectStyles() {
		if (stylesInjected) return;
		stylesInjected = true;
		if (typeof GM_addStyle === "function") {
			try {
				GM_addStyle(CSS);
				return;
			} catch (err) {
				console.warn(LOG_PREFIX, "GM_addStyle 失败，改用 style 标签", err);
			}
		}
		const style = document.createElement("style");
		style.dataset.ghpStyle = "1";
		style.textContent = CSS;
		(document.head || document.documentElement).appendChild(style);
	}

	// ---------------------------------------------------------------------------
	// URL 识别
	// ---------------------------------------------------------------------------

	function classify(url) {
		const host = url.hostname.toLowerCase();
		const path = url.pathname;

		if (host === "raw.githubusercontent.com" || host === "raw.github.com")
			return "raw";
		if (host === "gist.githubusercontent.com") return "gist";
		if (host === "codeload.github.com") return "archive";

		if (host === "gist.github.com") {
			if (/^\/[^/]+\/[^/]+\/raw(?:\/|$)/i.test(path)) return "gist";
			if (/^\/[^/]+\/[^/]+\/archive\/[^/]+\.zip$/i.test(path)) return "archive";
			return null;
		}

		if (host !== "github.com" && host !== "www.github.com") return null;

		if (
			/^\/[^/]+\/[^/]+\/releases\/(?:download\/|latest\/download\/)/i.test(path)
		)
			return "release";

		if (
			/^\/[^/]+\/[^/]+\/actions\/runs\/\d+\/artifacts\/\d+(?:\/zip)?\/?$/i.test(
				path,
			)
		)
			return "artifact";
		if (
			/^\/[^/]+\/[^/]+\/suites\/\d+\/artifacts\/\d+(?:\/zip)?\/?$/i.test(path)
		)
			return "artifact";

		if (
			/^\/[^/]+\/[^/]+\/archive\//i.test(path) &&
			/\.(?:zip|tar\.gz|tgz)\/?$/i.test(path)
		) {
			return "archive";
		}

		if (/^\/[^/]+\/[^/]+\/(?:tarball|zipball)\//i.test(path)) return "archive";
		if (/^\/[^/]+\/[^/]+\/raw\//i.test(path)) return "raw";

		if (
			/^\/[^/]+\/[^/]+\/(?:commit|pull|compare)\/[^/]+\.(?:patch|diff)$/i.test(
				path,
			)
		) {
			return "patch";
		}

		return null;
	}

	function proxyFor(href) {
		if (href.startsWith(settings.prefix)) return href;
		return settings.prefix + href;
	}

	function filenameFromUrl(url) {
		const parts = url.pathname.split("/").filter(Boolean);
		let name = parts.length ? parts[parts.length - 1] : "";
		try {
			name = decodeURIComponent(name);
		} catch (_) {
			// 保留原样。
		}
		return name;
	}

	function labelFor(anchor, kind, url) {
		let text = (anchor.innerText || anchor.textContent || "")
			.replace(/\s+/g, " ")
			.trim();
		if (!text) {
			text = (
				anchor.getAttribute("aria-label") ||
				anchor.getAttribute("title") ||
				""
			).trim();
		}

		const generic =
			/^(raw|download|download raw file|download zip|download tar(?:\.gz)?|view (?:patch|diff))$/i;
		if (!text || generic.test(text)) {
			if (kind === "artifact") {
				const row = anchor.closest("li, tr, .Box-row");
				const rowText = (row && row.innerText ? row.innerText : "")
					.replace(/\s+/g, " ")
					.trim();
				if (rowText) text = rowText;
			}
			if (!text || generic.test(text)) {
				text =
					filenameFromUrl(url) || (KIND[kind] && KIND[kind].tip) || "下载文件";
			}
		}

		return truncate(text, 96);
	}

	function buildTitle(kind, target) {
		const tip = (KIND[kind] && KIND[kind].tip) || "文件";
		const artifactNote =
			kind === "artifact"
				? "\ngh-proxy 会免登录提取公开仓库的 Actions 产物。"
				: "";
		const actionNote =
			settings.action === "copy"
				? "点击复制代理链接"
				: "Shift + 点击：复制代理链接";
		return `通过 gh-proxy 加速下载（${tip}）\n${target}${artifactNote}\n\n${actionNote}`;
	}

	function cleanUrl(url) {
		if (!url.hash) return url.href;
		const copy = new URL(url.href);
		copy.hash = "";
		return copy.href;
	}

	function inUserContent(anchor) {
		return !!anchor.closest(
			'.markdown-body, .comment-body, .js-comment-body, [data-testid="markdown-body"], .react-markdown, .ghp-ui',
		);
	}

	function menuScope(anchor) {
		return anchor.closest(
			'[role="menu"], .dropdown-menu, [data-component="ActionList"], [data-testid="action-menu"]',
		);
	}

	function rowHasButton(anchor) {
		const row = anchor.closest('li, tr, [role="listitem"], .Box-row');
		if (!row) return false;
		return !!row.querySelector(".ghp-proxy-btn, .ghp-proxy-menu-item");
	}

	function injectedFor(id) {
		if (!id) return null;
		return document.querySelector(`[data-ghp-proxy-id="${id}"]`);
	}

	function cleanupOrphanMenuHolders() {
		document.querySelectorAll(".ghp-proxy-menu-holder").forEach((holder) => {
			if (!holder.querySelector(".ghp-proxy-menu-item")) holder.remove();
		});
	}

	// ---------------------------------------------------------------------------
	// 按钮与菜单项
	// ---------------------------------------------------------------------------

	function createProxyButton(target, proxy, kind, label) {
		const button = makeEl("a", "ghp-proxy-btn");
		button.href = proxy;
		button.target = "_blank";
		button.rel = "noopener noreferrer";
		button.title = buildTitle(kind, target);
		button.setAttribute(
			"aria-label",
			`${(KIND[kind] && KIND[kind].tip) || "文件"}：${label}（gh-proxy 加速下载）`,
		);
		button.dataset.ghpProxyBtn = "1";
		button.dataset.ghpTarget = target;
		button.dataset.ghpKind = kind;
		button.dataset.ghpLabel = label;
		button.dataset.ghpProxyId = nextId();
		button.innerHTML = `${ICON}<span class="ghp-proxy-btn-text">${settings.action === "copy" ? "复制" : "代理"}</span>`;
		button.addEventListener("click", handleProxyClick);
		return button;
	}

	function createMenuEntry(anchor, target, proxy, kind, label) {
		const entry = createProxyButton(target, proxy, kind, label);
		entry.className = `${anchor.className || ""} ghp-proxy-menu-item`.trim();

		let suffix = "";
		try {
			const pathname = new URL(target).pathname;
			if (/\.tar\.gz$/i.test(pathname)) suffix = " TAR.GZ";
			else if (/\.zip$/i.test(pathname)) suffix = " ZIP";
		} catch (_) {
			// 忽略无法解析的 URL。
		}

		entry.innerHTML = `${ICON}<span class="ghp-proxy-menu-item-text">通过 gh-proxy 下载${suffix}</span>`;
		return entry;
	}

	function insertMenuEntry(anchor, target, proxy, kind, label) {
		const entry = createMenuEntry(anchor, target, proxy, kind, label);
		const semanticMenu = anchor.closest('[role="menu"], .dropdown-menu');
		if (semanticMenu) entry.setAttribute("role", "menuitem");

		const li = anchor.closest("li");
		if (li) {
			const holder = document.createElement("li");
			holder.className = `ghp-proxy-menu-holder${li.className ? ` ${li.className}` : ""}`;
			if (semanticMenu) holder.setAttribute("role", "none");
			holder.appendChild(entry);
			li.after(holder);
		} else {
			const holder = makeEl("div", "ghp-proxy-menu-holder");
			holder.appendChild(entry);
			anchor.after(holder);
		}
		return entry;
	}

	function placeInline(anchor, button) {
		if (anchor.matches('[data-testid="raw-button"]')) {
			const group = anchor.closest('[data-component="ButtonGroup"], .BtnGroup');
			if (group) {
				group.after(button);
				return;
			}
		}
		anchor.after(button);
	}

	function handleProxyClick(event) {
		const link = event.currentTarget;
		if (!link) return;
		const shouldCopy = event.shiftKey || settings.action === "copy";
		if (!shouldCopy) return;
		event.preventDefault();
		event.stopPropagation();
		void copyAndToast(link.href, "代理链接");
	}

	// ---------------------------------------------------------------------------
	// 扫描与注入
	// ---------------------------------------------------------------------------

	function scanPage() {
		if (!document.body) return;
		if (!settings.enabled) {
			updateFab();
			return;
		}

		cleanupOrphanMenuHolders();

		const anchors = document.querySelectorAll("a[href]");
		for (const anchor of anchors) {
			if (anchor.closest(".ghp-ui")) continue;
			if (
				anchor.classList.contains("ghp-proxy-btn") ||
				anchor.classList.contains("ghp-proxy-menu-item")
			) {
				continue;
			}

			if (anchor.dataset.ghpProxyProcessed) {
				if (injectedFor(anchor.dataset.ghpProxyId)) continue;
				delete anchor.dataset.ghpProxyProcessed;
				delete anchor.dataset.ghpProxyId;
			}

			if (inUserContent(anchor)) continue;

			const rawHref = anchor.getAttribute("href");
			if (
				!rawHref ||
				rawHref.startsWith("#") ||
				rawHref.startsWith("javascript:")
			)
				continue;

			let url;
			try {
				url = new URL(rawHref, document.baseURI);
			} catch (_) {
				continue;
			}
			if (url.protocol !== "https:" && url.protocol !== "http:") continue;

			const kind = classify(url);
			if (!kind) continue;

			if (
				(kind === "artifact" || kind === "release" || kind === "archive") &&
				rowHasButton(anchor)
			) {
				continue;
			}

			const target = cleanUrl(url);
			const proxy = proxyFor(target);
			const label = labelFor(anchor, kind, url);

			let injected = null;
			try {
				if (
					menuScope(anchor) &&
					(kind === "archive" || kind === "release" || kind === "patch")
				) {
					injected = insertMenuEntry(anchor, target, proxy, kind, label);
				} else {
					injected = createProxyButton(target, proxy, kind, label);
					placeInline(anchor, injected);
				}
			} catch (err) {
				console.warn(LOG_PREFIX, "注入下载按钮失败", err);
				continue;
			}

			if (!injected) continue;
			anchor.dataset.ghpProxyProcessed = "1";
			anchor.dataset.ghpProxyId = injected.dataset.ghpProxyId;
		}

		updateFab();
	}

	function scheduleScan(delay = 160) {
		if (!settings.enabled) return;
		if (scanTimer) clearTimeout(scanTimer);
		scanTimer = window.setTimeout(() => {
			scanTimer = 0;
			scanPage();
		}, delay);
	}

	function containsLinkNode(nodes) {
		for (const node of nodes) {
			if (node.nodeType !== 1) continue;
			if (
				node.matches &&
				node.matches("a[href], include-fragment, details, turbo-frame")
			)
				return true;
			if (node.querySelector && node.querySelector("a[href], include-fragment"))
				return true;
		}
		return false;
	}

	function startObserver() {
		if (observer || typeof MutationObserver !== "function") return;
		observer = new MutationObserver((records) => {
			if (!settings.enabled) return;
			for (const record of records) {
				if (record.type !== "childList") continue;
				if (
					record.target instanceof Element &&
					record.target.closest(".ghp-ui")
				)
					continue;
				if (
					containsLinkNode(record.addedNodes) ||
					containsLinkNode(record.removedNodes)
				) {
					scheduleScan();
					return;
				}
			}
		});
		observer.observe(document.documentElement, {
			childList: true,
			subtree: true,
		});
	}

	// ---------------------------------------------------------------------------
	// 批量面板
	// ---------------------------------------------------------------------------

	function collectLinks() {
		cleanupOrphanMenuHolders();
		const links = [];
		const seen = new Set();
		document
			.querySelectorAll(".ghp-proxy-btn, .ghp-proxy-menu-item")
			.forEach((node) => {
				if (node.closest(".ghp-ui")) return;
				// 菜单关闭后 GitHub 可能只是把弹层隐藏，这里避免把不可见项算进批量面板。
				if (
					node.closest(
						'[role="menu"], [data-component="ActionList"], .dropdown-menu',
					)
				) {
					const rect = node.getBoundingClientRect();
					if (rect.width === 0 || rect.height === 0) return;
				}
				const target = node.dataset.ghpTarget;
				if (!target || seen.has(target)) return;
				seen.add(target);
				links.push({
					url: target,
					proxy: proxyFor(target),
					kind: node.dataset.ghpKind || "release",
					label: node.dataset.ghpLabel || target,
				});
			});
		return links;
	}

	function removeFab() {
		if (fab) {
			fab.remove();
			fab = null;
		}
	}

	function createFab() {
		fab = makeEl("button", "ghp-fab ghp-ui");
		fab.type = "button";
		fab.title = "gh-proxy 批量下载";
		fab.setAttribute("aria-label", "打开 gh-proxy 批量下载面板");
		fab.innerHTML = `${ICON}<span>代理下载</span><span class="ghp-fab-count"></span>`;
		fab.addEventListener("click", openPanel);
		document.body.appendChild(fab);
	}

	function updateFab() {
		if (fab && !fab.isConnected) fab = null;

		if (!settings.enabled || !settings.batch) {
			removeFab();
			if (panel) closePanel();
			return;
		}

		const links = collectLinks();
		if (links.length < 2) {
			removeFab();
			if (panel) closePanel();
			return;
		}

		if (!fab) createFab();
		const count = String(links.length);
		if (fab.dataset.count !== count) {
			fab.dataset.count = count;
			const badge = fab.querySelector(".ghp-fab-count");
			if (badge) badge.textContent = count;
		}

		if (panel) {
			const signature = links.map((link) => link.url).join("\n");
			if (signature !== panelSignature) renderPanel(links);
		}
	}

	function buildPanel() {
		const overlay = makeEl("div", "ghp-overlay ghp-ui");
		overlay.dataset.ghpPanel = "1";

		const section = makeEl("section", "ghp-panel");
		section.tabIndex = -1;
		section.setAttribute("role", "dialog");
		section.setAttribute("aria-modal", "true");
		section.setAttribute("aria-labelledby", "ghp-panel-title");

		const head = makeEl("div", "ghp-panel-head");
		const heading = makeEl("div");
		const title = makeEl("div", "ghp-panel-title", "gh-proxy 批量下载");
		title.id = "ghp-panel-title";
		const sub = makeEl("div", "ghp-panel-sub");
		heading.append(title, sub);

		const actions = makeEl("div", "ghp-panel-head-actions");

		const settingsButton = makeEl("button", "ghp-icon-btn");
		settingsButton.type = "button";
		settingsButton.title = "设置";
		settingsButton.setAttribute("aria-label", "gh-proxy 设置");
		settingsButton.innerHTML = GEAR_ICON;
		settingsButton.addEventListener("click", () => {
			closePanel();
			openSettings();
		});

		const closeButton = makeEl("button", "ghp-icon-btn", "×");
		closeButton.type = "button";
		closeButton.title = "关闭";
		closeButton.dataset.ghpClose = "1";
		closeButton.setAttribute("aria-label", "关闭批量下载面板");
		closeButton.addEventListener("click", closePanel);

		actions.append(settingsButton, closeButton);
		head.append(heading, actions);

		const list = makeEl("div", "ghp-panel-list");
		list.setAttribute("role", "group");
		list.setAttribute("aria-label", "可加速的下载链接");

		const foot = makeEl("div", "ghp-panel-foot");
		const selectAll = makeEl("button", "ghp-btn", "全选");
		selectAll.type = "button";
		selectAll.dataset.ghpSelectAll = "1";
		selectAll.addEventListener("click", () => selectAllLinks(true));

		const selectNone = makeEl("button", "ghp-btn", "清空");
		selectNone.type = "button";
		selectNone.dataset.ghpSelectNone = "1";
		selectNone.addEventListener("click", () => selectAllLinks(false));

		const selectedCount = makeEl("span", "ghp-selected", "已选 0");

		const spacer = makeEl("span", "ghp-spacer");

		const copyAll = makeEl("button", "ghp-btn", "复制全部");
		copyAll.type = "button";
		copyAll.dataset.ghpCopyAll = "1";
		copyAll.addEventListener("click", () => {
			if (!panelLinks.length) {
				toast("当前没有可复制的链接");
				return;
			}
			void copyAndToast(
				panelLinks.map((link) => link.proxy).join("\n"),
				"代理链接",
				panelLinks.length,
			);
		});

		const copySelected = makeEl(
			"button",
			"ghp-btn ghp-btn-primary",
			"复制选中",
		);
		copySelected.type = "button";
		copySelected.dataset.ghpCopySelected = "1";
		copySelected.disabled = true;
		copySelected.addEventListener("click", () => {
			const links = panelLinks.filter((link) => panelSelected.has(link.url));
			if (!links.length) {
				toast("请先勾选要复制的链接");
				return;
			}
			void copyAndToast(
				links.map((link) => link.proxy).join("\n"),
				"代理链接",
				links.length,
			);
		});

		foot.append(
			selectAll,
			selectNone,
			selectedCount,
			spacer,
			copyAll,
			copySelected,
		);

		section.append(head, list, foot);
		overlay.appendChild(section);
		overlay.addEventListener("click", (event) => {
			if (event.target === overlay) closePanel();
		});

		return overlay;
	}

	function selectionState() {
		return panelSelected;
	}

	function updatePanelSelection() {
		if (!panel) return;
		const count = selectionState().size;
		const counter = panel.querySelector(".ghp-selected");
		if (counter) counter.textContent = `已选 ${count}`;
		const copySelected = panel.querySelector("[data-ghp-copy-selected]");
		if (copySelected) copySelected.disabled = count === 0;
	}

	function selectAllLinks(checked) {
		if (!panel) return;
		panelSelected = new Set();
		if (checked) panelLinks.forEach((link) => panelSelected.add(link.url));
		panel.querySelectorAll(".ghp-row-check").forEach((checkbox) => {
			checkbox.checked = checked;
		});
		updatePanelSelection();
	}

	function renderPanel(links) {
		if (!panel) return;
		panelLinks = links;
		panelSignature = links.map((link) => link.url).join("\n");

		const valid = new Set(links.map((link) => link.url));
		panelSelected.forEach((url) => {
			if (!valid.has(url)) panelSelected.delete(url);
		});

		const list = panel.querySelector(".ghp-panel-list");
		if (!list) return;
		list.replaceChildren();

		for (const link of links) {
			const row = makeEl("div", "ghp-row");

			const checkbox = document.createElement("input");
			checkbox.type = "checkbox";
			checkbox.className = "ghp-row-check";
			checkbox.checked = panelSelected.has(link.url);
			checkbox.dataset.ghpUrl = link.url;
			checkbox.setAttribute("aria-label", `选择 ${link.label}`);
			checkbox.addEventListener("change", () => {
				if (checkbox.checked) panelSelected.add(link.url);
				else panelSelected.delete(link.url);
				updatePanelSelection();
			});

			const name = makeEl("span", "ghp-row-name", link.label);
			name.title = `${link.label}\n${link.url}`;

			const kind = makeEl(
				"span",
				"ghp-kind",
				(KIND[link.kind] && KIND[link.kind].name) || "文件",
			);
			kind.title = (KIND[link.kind] && KIND[link.kind].tip) || "下载文件";

			const open = makeEl("a", "ghp-row-open");
			open.href = link.proxy;
			open.target = "_blank";
			open.rel = "noopener noreferrer";
			open.title = "在新标签页打开代理链接";
			open.setAttribute("aria-label", `打开 ${link.label} 的代理链接`);
			open.innerHTML = EXTERNAL_ICON;

			row.append(checkbox, name, kind, open);
			row.addEventListener("click", (event) => {
				if (event.target.closest("a, input")) return;
				checkbox.checked = !checkbox.checked;
				checkbox.dispatchEvent(new Event("change"));
			});

			list.appendChild(row);
		}

		const sub = panel.querySelector(".ghp-panel-sub");
		if (sub) sub.textContent = `检测到 ${links.length} 个可加速的下载链接`;
		updatePanelSelection();
	}

	function onPanelKeydown(event) {
		if (event.key !== "Escape") return;
		event.stopPropagation();
		closePanel();
	}

	function closePanel() {
		if (panel) {
			panel.remove();
			panel = null;
		}
		panelLinks = [];
		panelSelected = new Set();
		panelSignature = "";
		document.removeEventListener("keydown", onPanelKeydown, true);
	}

	function openPanel() {
		if (!settings.enabled || !settings.batch) return;
		const links = collectLinks();
		if (links.length < 2) {
			toast("本页暂未发现多个可加速的下载链接");
			return;
		}
		closePanel();
		closeSettings();
		panel = buildPanel();
		document.body.appendChild(panel);
		document.addEventListener("keydown", onPanelKeydown, true);
		renderPanel(links);
		window.requestAnimationFrame(() => {
			const section = panel && panel.querySelector(".ghp-panel");
			if (section) section.focus({ preventScroll: true });
		});
	}

	// ---------------------------------------------------------------------------
	// 设置弹窗
	// ---------------------------------------------------------------------------

	function showSettingsError(dialog, message) {
		const error = dialog.querySelector("[data-ghp-error]");
		if (!error) return;
		error.textContent = message;
		error.classList.add("ghp-error-show");
	}

	function hideSettingsError(dialog) {
		const error = dialog.querySelector("[data-ghp-error]");
		if (!error) return;
		error.textContent = "";
		error.classList.remove("ghp-error-show");
	}

	function applySettingsFromDialog(dialog) {
		const enabled = !!dialog.querySelector("[data-ghp-enabled]").checked;
		const batch = !!dialog.querySelector("[data-ghp-batch]").checked;
		const action =
			dialog.querySelector("[data-ghp-action]").value === "copy"
				? "copy"
				: "open";
		const prefixInput = dialog.querySelector("[data-ghp-prefix]");
		const prefix = normalizePrefix(prefixInput.value);
		if (!prefix) {
			showSettingsError(
				dialog,
				"请输入合法的 http(s) 代理前缀，例如 https://gh-proxy.com/",
			);
			prefixInput.focus();
			return;
		}

		settings = { enabled, batch, action, prefix };
		const saved = persistSettings();
		closeSettings();
		rebuildUi();
		toast(
			saved ? "gh-proxy 设置已保存" : "设置已在本次页面生效，但保存失败",
			saved ? "success" : "error",
		);
	}

	function resetSettingsForm(dialog) {
		dialog.querySelector("[data-ghp-enabled]").checked = DEFAULTS.enabled;
		dialog.querySelector("[data-ghp-batch]").checked = DEFAULTS.batch;
		dialog.querySelector("[data-ghp-action]").value = DEFAULTS.action;
		dialog.querySelector("[data-ghp-prefix]").value = DEFAULTS.prefix;
		hideSettingsError(dialog);
	}

	function buildSettings() {
		const overlay = makeEl("div", "ghp-overlay ghp-overlay-center ghp-ui");
		overlay.dataset.ghpSettingsDialog = "1";

		const section = makeEl("section", "ghp-panel ghp-settings");
		section.tabIndex = -1;
		section.setAttribute("role", "dialog");
		section.setAttribute("aria-modal", "true");
		section.setAttribute("aria-labelledby", "ghp-settings-title");

		const head = makeEl("div", "ghp-panel-head");
		const heading = makeEl("div");
		const title = makeEl("div", "ghp-panel-title", "gh-proxy 设置");
		title.id = "ghp-settings-title";
		const sub = makeEl("div", "ghp-panel-sub", "设置会保存在油猴脚本管理器中");
		heading.append(title, sub);

		const actions = makeEl("div", "ghp-panel-head-actions");
		const closeButton = makeEl("button", "ghp-icon-btn", "×");
		closeButton.type = "button";
		closeButton.title = "关闭";
		closeButton.dataset.ghpCancel = "1";
		closeButton.setAttribute("aria-label", "关闭设置");
		closeButton.addEventListener("click", closeSettings);
		actions.append(closeButton);
		head.append(heading, actions);

		const body = makeEl("div", "ghp-settings-body");

		const enabledLabel = makeEl("label", "ghp-field");
		const enabledInput = document.createElement("input");
		enabledInput.type = "checkbox";
		enabledInput.checked = settings.enabled;
		enabledInput.dataset.ghpEnabled = "1";
		enabledLabel.append(
			enabledInput,
			makeEl("span", "", "在 GitHub 下载入口旁显示“代理”按钮"),
		);

		const batchLabel = makeEl("label", "ghp-field");
		const batchInput = document.createElement("input");
		batchInput.type = "checkbox";
		batchInput.checked = settings.batch;
		batchInput.dataset.ghpBatch = "1";
		batchLabel.append(
			batchInput,
			makeEl("span", "", "显示批量下载面板（检测到 2 个以上链接时）"),
		);

		const actionLabel = makeEl("label", "ghp-field-col");
		actionLabel.append(makeEl("span", "ghp-field-label", "点击“代理”按钮时"));
		const actionSelect = document.createElement("select");
		actionSelect.className = "ghp-input";
		actionSelect.dataset.ghpAction = "1";
		const openOption = makeEl("option", "", "在新标签页打开代理链接");
		openOption.value = "open";
		const copyOption = makeEl("option", "", "复制代理链接到剪贴板");
		copyOption.value = "copy";
		actionSelect.append(openOption, copyOption);
		actionSelect.value = settings.action;
		actionLabel.append(actionSelect);

		const prefixLabel = makeEl("label", "ghp-field-col");
		prefixLabel.append(makeEl("span", "ghp-field-label", "代理前缀"));
		const prefixInput = document.createElement("input");
		prefixInput.type = "text";
		prefixInput.className = "ghp-input";
		prefixInput.dataset.ghpPrefix = "1";
		prefixInput.value = settings.prefix;
		prefixInput.spellcheck = false;
		prefixInput.autocomplete = "off";
		prefixInput.placeholder = DEFAULTS.prefix;
		prefixLabel.append(prefixInput);

		const prefixHint = makeEl(
			"p",
			"ghp-hint",
			"原始链接会拼接到前缀之后，例如 https://gh-proxy.com/ + https://github.com/owner/repo/releases/download/v1/app.zip。可换成 https://gh-proxy.org/ 或自建代理。",
		);

		const error = makeEl("p", "ghp-error");
		error.dataset.ghpError = "1";
		error.setAttribute("role", "alert");

		const note = makeEl(
			"p",
			"ghp-hint",
			"Shift + 点击任意“代理”按钮可临时复制代理链接。Actions 产物由 gh-proxy 免登录提取；私有仓库、已过期产物仍可能下载失败。",
		);

		body.append(
			enabledLabel,
			batchLabel,
			actionLabel,
			prefixLabel,
			prefixHint,
			error,
			note,
		);

		const foot = makeEl("div", "ghp-panel-foot");

		const resetButton = makeEl("button", "ghp-btn", "恢复默认");
		resetButton.type = "button";
		resetButton.dataset.ghpReset = "1";
		resetButton.addEventListener("click", () => resetSettingsForm(overlay));

		const spacer = makeEl("span", "ghp-spacer");

		const cancelButton = makeEl("button", "ghp-btn", "取消");
		cancelButton.type = "button";
		cancelButton.dataset.ghpCancel = "1";
		cancelButton.addEventListener("click", closeSettings);

		const saveButton = makeEl("button", "ghp-btn ghp-btn-primary", "保存");
		saveButton.type = "button";
		saveButton.dataset.ghpSave = "1";
		saveButton.addEventListener("click", () =>
			applySettingsFromDialog(overlay),
		);

		foot.append(resetButton, spacer, cancelButton, saveButton);

		section.append(head, body, foot);
		overlay.appendChild(section);
		overlay.addEventListener("click", (event) => {
			if (event.target === overlay) closeSettings();
		});

		return overlay;
	}

	function onSettingsKeydown(event) {
		if (event.key !== "Escape") return;
		event.stopPropagation();
		closeSettings();
	}

	function closeSettings() {
		if (settingsDialog) {
			settingsDialog.remove();
			settingsDialog = null;
		}
		document.removeEventListener("keydown", onSettingsKeydown, true);
	}

	function openSettings() {
		closePanel();
		closeSettings();
		settingsDialog = buildSettings();
		document.body.appendChild(settingsDialog);
		document.addEventListener("keydown", onSettingsKeydown, true);
		window.requestAnimationFrame(() => {
			const section =
				settingsDialog && settingsDialog.querySelector(".ghp-panel");
			if (section) section.focus({ preventScroll: true });
		});
	}

	// ---------------------------------------------------------------------------
	// 重建、菜单与导航
	// ---------------------------------------------------------------------------

	function rebuildUi() {
		closePanel();
		closeSettings();
		removeFab();
		document
			.querySelectorAll(".ghp-proxy-menu-holder")
			.forEach((holder) => holder.remove());
		document
			.querySelectorAll(".ghp-proxy-btn, .ghp-proxy-menu-item")
			.forEach((node) => node.remove());
		document
			.querySelectorAll("a[data-ghp-proxy-processed]")
			.forEach((anchor) => {
				delete anchor.dataset.ghpProxyProcessed;
				delete anchor.dataset.ghpProxyId;
			});
		panelLinks = [];
		panelSelected = new Set();
		panelSignature = "";
		if (settings.enabled) scanPage();
		else updateFab();
	}

	function toggleEnabled() {
		settings = { ...settings, enabled: !settings.enabled };
		const saved = persistSettings();
		rebuildUi();
		toast(
			settings.enabled
				? "已启用 gh-proxy 下载按钮"
				: "已禁用 gh-proxy 下载按钮",
			saved ? "success" : "error",
		);
	}

	function rescanPage() {
		rebuildUi();
		toast(settings.enabled ? "已重新扫描下载链接" : "gh-proxy 按钮已禁用");
	}

	function copyAllPageLinks() {
		const links = collectLinks();
		if (!links.length) {
			toast("本页暂未发现可加速的下载链接");
			return;
		}
		void copyAndToast(
			links.map((link) => link.proxy).join("\n"),
			"代理链接",
			links.length,
		);
	}

	function registerMenus() {
		if (menusRegistered || typeof GM_registerMenuCommand !== "function") return;
		menusRegistered = true;
		try {
			GM_registerMenuCommand("gh-proxy：设置…", openSettings);
			GM_registerMenuCommand("gh-proxy：启用 / 禁用", toggleEnabled);
			GM_registerMenuCommand("gh-proxy：重新扫描下载链接", rescanPage);
			GM_registerMenuCommand(
				"gh-proxy：复制本页全部代理链接",
				copyAllPageLinks,
			);
		} catch (err) {
			console.warn(LOG_PREFIX, "注册菜单失败", err);
		}
	}

	function handleNavigation() {
		closePanel();
		closeSettings();
		cleanupOrphanMenuHolders();
		scheduleScan(0);
	}

	function bindNavigationEvents() {
		for (const eventName of [
			"turbo:load",
			"turbo:render",
			"pjax:end",
			"soft-nav:end",
		]) {
			document.addEventListener(eventName, handleNavigation, true);
		}
		document.addEventListener(
			"turbo:before-render",
			() => {
				closePanel();
				closeSettings();
			},
			true,
		);
	}

	function init() {
		if (!document.body) {
			window.addEventListener("DOMContentLoaded", init, { once: true });
			return;
		}

		injectStyles();
		registerMenus();
		bindNavigationEvents();

		if (settings.enabled) scanPage();
		else updateFab();

		startObserver();

		if (document.readyState !== "complete") {
			window.addEventListener("load", () => scheduleScan(0), { once: true });
		}
	}

	init();
})();
