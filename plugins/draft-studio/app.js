function Tn(){let e=globalThis.__ZCC_PLUGIN_HOST__;if(!e)throw new Error("plugin host is not available");return e}function Re(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function at(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}async function In(e,t,o){return Tn().callRpc(e,t,o)}async function jt(e,t){return Tn().setSettings(e,t)}function Rn(e){return{__zccPluginApp:!0,setup:e}}function Xe(){return Re().useRpc?.()??at("useRpc")}function Ft(e,t){Re().useRealtime?.(e,t)}function Ut(){return Re().useSettings?.()??{values:void 0,isLoading:!0}}function Vt(){return Re().useZccContext?.()??{projectId:null,threadId:null}}function zt(){return Re().useZccNavigate?.()??at("useZccNavigate")}function Je(){return Re().useComposer?.()??at("useComposer")}function Bt(){return Re().useComposerView?.()??at("useComposerView")}var $t="zcc:draft-studio:switch-studio-tab",Gt="zcc:draft-studio:open-studio-settings",dt=null,Qe=!1;function Wt(e){if(dt=e,Qe=!1,typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent($t,{detail:{tab:e}}))}catch{}}function Cn(){let e=dt;return dt=null,e}function Pn(e){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=o=>{let n=o.detail;(n?.tab==="studio"||n?.tab==="history")&&(dt=null,e(n.tab))};return window.addEventListener($t,t),()=>window.removeEventListener($t,t)}function An(){if(Qe=!0,typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent(Gt))}catch{}}function Mn(){let e=Qe;return Qe=!1,e}function Dn(e){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=()=>{Qe=!1,e()};return window.addEventListener(Gt,t),()=>window.removeEventListener(Gt,t)}var L=globalThis.__ZCC_HOST_REACT__;var ja=L.Children,Fa=L.Component,Ua=L.Fragment,Va=L.StrictMode,za=L.Suspense,Ba=L.cloneElement,$a=L.createContext,Ga=L.createElement,Wa=L.createRef,Ya=L.forwardRef,Ka=L.isValidElement,qa=L.lazy,Za=L.memo,Xa=L.startTransition,S=L.useCallback,Ja=L.useContext,Qa=L.useDebugValue,ed=L.useDeferredValue,A=L.useEffect,td=L.useId,nd=L.useImperativeHandle,od=L.useInsertionEffect,rd=L.useLayoutEffect,N=L.useMemo,kn=L.useReducer,x=L.useRef,b=L.useState,id=L.useSyncExternalStore,sd=L.useTransition,ad=L.version;function fr(e){if(!e||typeof e!="object")return!0;let t=e.cleanupEnabled;if(t===!1)return!1;if(t===!0)return!0;if(typeof t=="string"){let o=t.trim().toLowerCase();if(o==="false")return!1;if(o==="true")return!0}return!(typeof e.llmProvider=="string"&&e.llmProvider.trim()==="none")}function ue(e){return!(!fr(e)||e&&typeof e.llmProvider=="string"&&e.llmProvider.trim()==="none")}function He(e){if(typeof e=="string"){let t=e.trim();if(t&&t!=="none")return t}return"assistant"}var gr={assistant:"Assistant",openai:"OpenAI",anthropic:"Anthropic",google:"Gemini"};function Ce(e,t,o){let n=typeof e=="string"?e.trim():"",r=typeof t=="string"?t.trim():"",s=typeof o=="string"?o.trim():"";if((!n||n==="assistant")&&(!r||r==="assistant"))return"Assistant";let d=s||r||gr[n]||n||"Assistant";return/^default assistant\b/i.test(d)?"Assistant":d.replace(/\s*\([^)]*\)\s*$/,"").trim()||d}var lt="draftStudio.transcribe",Pe="draftStudio.status",Nn="draftStudio.rephrase",et="draftStudio.availableModels",he="draftStudio.settings.get",ie="draftStudio.settings.update",Ln="draftStudio.history.list",_n="draftStudio.history.star",On="draftStudio.history.delete",ct="draftStudio.history.clear",Hn="draftStudio.history.projects",ut="draftStudio:settingsChanged",je="draftStudio:preferencesChanged",pt="draftStudio:modelsUpdated",jn="draftStudio:historyChanged",te={state:"draftStudio.localWhisper.state",installRuntime:"draftStudio.localWhisper.installRuntime",cancelRuntimeInstall:"draftStudio.localWhisper.cancelRuntimeInstall",setAccelerator:"draftStudio.localWhisper.setAccelerator",downloadModel:"draftStudio.localWhisper.downloadModel",cancelModelDownload:"draftStudio.localWhisper.cancelModelDownload",removeModel:"draftStudio.localWhisper.removeModel",selectModel:"draftStudio.localWhisper.selectModel",start:"draftStudio.localWhisper.start",stop:"draftStudio.localWhisper.stop"};var Fe=["standard","grammar","casual","conversational","formal","technical","custom"];var mt="general",ye={general:"General",coding:"Coding / Agent",structured:"Structured (XML)",concise:"Concise"},I={improve:"improve",executive:"executive",spec:"spec",prompt:"prompt",custom:"custom",translate:"translate"},Ue=new Set(Object.values(I)),cd=new Set([I.spec,I.prompt]);function ft(e){if(Array.isArray(e?.availableSttProviders)){let o=new Set(e.availableSttProviders.filter(n=>typeof n=="string"&&n.length>0));return o.add("system"),Array.from(o)}let t=["system"];return typeof e?.sttProvider=="string"&&e.sttProvider.length>0&&e.sttProvider!=="system"&&e.sttKeyConfigured===!0&&t.push(e.sttProvider),t}var de="draft-studio",gt="draft-studio",Ve="history";function Yt(e,t){if(typeof e=="boolean")return e;if(typeof e=="string"){let o=e.trim().toLowerCase();if(o==="true")return!0;if(o==="false")return!1}return t}function Fn(e){let t=e??{};if((t.legacyMicScope==="main"||t.legacyMicScope==="projects")&&t.micVisibility===void 0&&(t.composerMicEnabled===void 0||Yt(t.composerMicEnabled,!0)===!0))return t.legacyMicScope;if(t.composerMicEnabled!==void 0||typeof t.micVisibility!="string")return;let o=t.micVisibility.trim().toLowerCase();if(o==="off"||o==="false")return"off";if(o==="main"||o==="projects"||o==="both")return o;if(o==="true")return"both"}function br(e){let t=e??{};if(t.composerMicEnabled!==void 0)return Yt(t.composerMicEnabled,!0);let o=Fn(t);return o!=="off"}function Un(e,t){return e.composerMicEnabled?e.legacyMicScope==="main"?!t:e.legacyMicScope==="projects"?t:e.legacyMicScope!=="off":!1}function Kt(e){let t=e??{},o=Fn(t),n={showInProjects:Yt(t.showInProjects,!0),composerMicEnabled:br(t)};return(o==="main"||o==="projects")&&(n.legacyMicScope=o),n}var bt=[{code:"auto",label:"Detect automatically"},{code:"af",label:"Afrikaans"},{code:"ar",label:"Arabic"},{code:"hy",label:"Armenian"},{code:"az",label:"Azerbaijani"},{code:"eu",label:"Basque"},{code:"be",label:"Belarusian"},{code:"bn",label:"Bengali"},{code:"bs",label:"Bosnian"},{code:"bg",label:"Bulgarian"},{code:"ca",label:"Catalan"},{code:"zh",label:"Chinese"},{code:"hr",label:"Croatian"},{code:"cs",label:"Czech"},{code:"da",label:"Danish"},{code:"nl",label:"Dutch"},{code:"en",label:"English"},{code:"et",label:"Estonian"},{code:"fi",label:"Finnish"},{code:"fr",label:"French"},{code:"gl",label:"Galician"},{code:"ka",label:"Georgian"},{code:"de",label:"German"},{code:"el",label:"Greek"},{code:"gu",label:"Gujarati"},{code:"he",label:"Hebrew"},{code:"hi",label:"Hindi"},{code:"hu",label:"Hungarian"},{code:"is",label:"Icelandic"},{code:"id",label:"Indonesian"},{code:"ga",label:"Irish"},{code:"it",label:"Italian"},{code:"ja",label:"Japanese"},{code:"kn",label:"Kannada"},{code:"kk",label:"Kazakh"},{code:"ko",label:"Korean"},{code:"lv",label:"Latvian"},{code:"lt",label:"Lithuanian"},{code:"mk",label:"Macedonian"},{code:"ms",label:"Malay"},{code:"ml",label:"Malayalam"},{code:"mt",label:"Maltese"},{code:"mr",label:"Marathi"},{code:"ne",label:"Nepali"},{code:"no",label:"Norwegian"},{code:"fa",label:"Persian"},{code:"pl",label:"Polish"},{code:"pt",label:"Portuguese"},{code:"pa",label:"Punjabi"},{code:"ro",label:"Romanian"},{code:"ru",label:"Russian"},{code:"sr",label:"Serbian"},{code:"sk",label:"Slovak"},{code:"sl",label:"Slovenian"},{code:"es",label:"Spanish"},{code:"sw",label:"Swahili"},{code:"sv",label:"Swedish"},{code:"tl",label:"Tagalog"},{code:"ta",label:"Tamil"},{code:"te",label:"Telugu"},{code:"th",label:"Thai"},{code:"tr",label:"Turkish"},{code:"uk",label:"Ukrainian"},{code:"ur",label:"Urdu"},{code:"vi",label:"Vietnamese"},{code:"cy",label:"Welsh"}],Ae="en",qt=bt.filter(e=>e.code!=="auto");function xe(e){if(typeof e!="string")return;let t=e.trim().toLowerCase();if(t)return qt.find(o=>o.code.toLowerCase()===t||o.label.toLowerCase()===t)}var Vn="zcc:draft-studio:studio-draft:v1";function Zt(e){return e?`${Vn}:project:${e}`:Vn}var pe=[{id:"standard",label:"Standard",desc:"Fix grammar & clarity while keeping your natural tone and length."},{id:"grammar",label:"Grammar only",desc:"Fix only grammar, spelling, and punctuation without rewording or changing tone."},{id:"casual",label:"Casual",desc:"Relaxed, everyday phrasing \u2014 natural without sounding stiff."},{id:"conversational",label:"Conversational",desc:"Warm, natural, and easy to read \u2014 like speaking clearly."},{id:"formal",label:"Professional",desc:"Polished, respectful phrasing for emails, PRs, or stakeholders."},{id:"technical",label:"Technical",desc:"Precise, unambiguous engineering phrasing without fluff."}],vt={standard:"Standard (Fix & clarify)",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom"},me=[{id:"general",label:ye.general,desc:"Adaptive Markdown prompt that scales structure to task complexity."},{id:"coding",label:ye.coding,desc:"Actionable engineering prompt with context, constraints, and verification."},{id:"structured",label:ye.structured,desc:"Modular XML-tagged template with clean section delimiters."},{id:"concise",label:ye.concise,desc:"Compact, direct outcome-first prompt without decorative templates."}],tt=[{id:I.improve,title:"Improve writing",icon:"\u2728",desc:"Fix grammar, phrasing & punctuation without extending length.",tone:"standard"},{id:I.executive,title:"Summarize",icon:"\u26A1",desc:"Condense into punchy bullet points.",instruction:"Summarize the core request into crisp, high-level executive bullet points.",tone:"formal"},{id:I.spec,title:"Create a technical spec",icon:"\u{1F4D0}",desc:"Format with Goals, Context, Steps.",instruction:"Transform into a structured technical spec with ## Goal, ## Architecture, and ## Implementation Steps.",tone:"technical"}],ht=[...tt,{id:I.prompt,title:"Create an AI prompt",icon:"\u2726",desc:"Turn rough notes into a clear, structured AI prompt."},{id:I.translate,title:"Translate",icon:"\u{1F310}",desc:"Translate draft into another language."},{id:I.custom,title:"Custom instructions",icon:"\u2318",desc:"Describe any rewrite rule."}];function Xt(e,t){switch(e){case I.improve:return t?"Improving...":"Improve text";case I.executive:return t?"Summarizing...":"Summarize";case I.spec:return t?"Creating spec...":"Create spec";case I.prompt:return t?"Creating prompt...":"Create prompt";case I.custom:return t?"Running...":"Run instructions";case I.translate:return t?"Translating...":"Translate";default:return t?"Transforming...":"Transform text"}}function Jt(e,t,o,n=ye[mt]){switch(e){case I.improve:return`\u2B07 Improve writing \xB7 ${t}`;case I.prompt:return`\u2B07 Create an AI prompt \xB7 ${n}`;case I.translate:return`\u2B07 Translate \xB7 ${xe(o)?.label??o}`;case I.custom:return"\u2B07 Custom instructions";default:return`\u2B07 ${tt.find(r=>r.id===e)?.title??"Refine pipeline"}`}}var zn={system:"Host STT",openai:"OpenAI","google-gemini":"Google Gemini","local-whisper":"Local Whisper"};function fe(e){return e==="openai"||e==="google-gemini"}var Qt=[{id:"google-gemini",label:"Google Gemini"},{id:"local-whisper",label:"Local Whisper (on this device)"},{id:"openai",label:"OpenAI (Whisper)"},{id:"system",label:"System (Zana Voice)"}],Bn=[{id:"assistant",displayName:"Zana Assistant",models:[{id:"assistant",key:"assistant",label:"Default Assistant (Host Agent)",providerId:"assistant"}]}],en=[1500,3e3];var xt="::";function Se(e,t){return`${e}${xt}${t}`}function tn(e){let t=e.trim(),o=t?t.split(/\s+/).length:0;return`${o} ${o===1?"word":"words"}`}function nn(e){let t=Math.floor(e/60),o=Math.floor(e%60);return`${t}:${String(o).padStart(2,"0")}`}var yt={inputText:"",outputText:"",historyEntryId:null,resultHistoryEntryId:null,selectedProviderId:"assistant",selectedModelId:"assistant",userManuallySelected:!1,sttProvider:"system",sttModel:"",selectedPresetId:I.improve,selectedToneId:"standard",selectedPromptStyle:"general",targetLanguage:Ae,customPrompt:""};function $n(e){return typeof e=="string"&&e.trim()?e.trim():null}function vr(e){let t=I.improve,o="standard",n="general";return e.selectedPresetId==="polish"?t=I.improve:e.selectedPresetId==="chat"?(t=I.improve,o="conversational"):typeof e.selectedPresetId=="string"&&Ue.has(e.selectedPresetId)&&(t=e.selectedPresetId),typeof e.selectedToneId=="string"&&pe.some(r=>r.id===e.selectedToneId)&&(o=e.selectedToneId),typeof e.selectedPromptStyle=="string"&&me.some(r=>r.id===e.selectedPromptStyle)&&(n=e.selectedPromptStyle),{selectedPresetId:t,selectedToneId:o,selectedPromptStyle:n}}function Gn(e){if(!e)return yt;let t=JSON.parse(e);if(!t||typeof t!="object"||Array.isArray(t))return yt;let o=t,n=typeof o.inputText=="string"?o.inputText:"",r=typeof o.outputText=="string"?o.outputText:"",s=$n(o.historyEntryId),d=n.trim()?s:null,a=r.trim()?o.resultHistoryEntryId!==void 0?$n(o.resultHistoryEntryId):s:null,{selectedPresetId:l,selectedToneId:c,selectedPromptStyle:u}=vr(o);return{inputText:n,outputText:r,historyEntryId:d,resultHistoryEntryId:a,selectedProviderId:typeof o.selectedProviderId=="string"&&o.selectedProviderId||"assistant",selectedModelId:typeof o.selectedModelId=="string"&&o.selectedModelId||"assistant",userManuallySelected:o.userManuallySelected===!0,sttProvider:typeof o.sttProvider=="string"&&o.sttProvider||"system",sttModel:typeof o.sttModel=="string"?o.sttModel:"",selectedPresetId:l,selectedToneId:c,selectedPromptStyle:u,targetLanguage:xe(o.targetLanguage)?.code??Ae,customPrompt:typeof o.customPrompt=="string"?o.customPrompt:""}}var Wn=globalThis.__ZCC_HOST_REACT__,F=Wn.Fragment;function i(e,t,o){return Wn.createElement(e,o===void 0?t:{...t,key:o})}var p=i;function ze({id:e,ariaLabel:t,value:o,providerOptions:n,customOption:r,emptyOptionLabel:s,disabled:d=!1,isLoading:a,refreshDisabled:l,refreshAriaLabel:c="Refresh models",refreshTitleLoading:u="Refreshing models\u2026",refreshTitleIdle:m="Refresh models",rowClassName:f="ds-model-row",rowTitle:g,selectClassName:v="ds-select",refreshClassName:h="ds-refresh-btn",onChange:y,onRefresh:E}){let w=n.filter(R=>R.models.length>0),C=w.length===0&&!r&&!!s;return p("div",{className:f,title:g,children:[p("select",{id:e,className:v,"aria-label":t,value:o,disabled:d,onChange:R=>y(R.target.value),children:[C?i("option",{value:"",children:s}):null,r?i("option",{value:r.value,children:r.label}):null,w.map(R=>i("optgroup",{label:`${R.displayName}${R.isComposerMatch?" \u2605":""}`,children:R.models.map(P=>{let M=Se(R.id,P.key||P.id);return p("option",{value:M,children:[P.label,P.isComposerMatch?" \u2605":""]},M)})},R.id))]}),i("button",{type:"button",className:h,onClick:E,disabled:l??(d||a),"aria-label":c,title:a?u:m,children:a?"\u2026":"\u21BB"})]})}var on=`/* Base Container */
.ds-mic {
  display: inline-flex;
  align-items: center;
  height: 36px;
  box-sizing: border-box;
  vertical-align: middle;
  background: transparent;
  border: none;
  user-select: none;
  position: relative;
}

.ds-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Base button reset */
.ds-mic-button {
  box-sizing: border-box;
  font: inherit;
}

.ds-mic-button:focus-visible {
  outline: 2px solid var(--focus-ring, #4a90e2);
  outline-offset: 2px;
}

.ds-mic-button:disabled {
  opacity: 0.6;
  cursor: progress;
}

/* Dictation Pill Container: shared morphing capsule across all phases */
.ds-dictation-pill {
  display: inline-flex;
  align-items: center;
  height: 36px;
  border-radius: 9999px;
  background: var(--ds-pill-bg, #181920);
  border: 1px solid var(--ds-pill-border, rgba(239, 68, 68, 0.35));
  transition: width 0.28s cubic-bezier(0.16, 1, 0.3, 1),
              border-color 0.25s ease,
              box-shadow 0.25s ease,
              background 0.25s ease,
              padding 0.25s cubic-bezier(0.16, 1, 0.3, 1),
              transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  box-sizing: border-box;
}

/* 1. Idle: Split Capsule Pill (Left: one-click mic, Right: AI text-improvement indicator) */
.ds-mic.ds-phase-idle {
  width: auto;
  height: 36px;
  border-radius: 9999px;
  background: var(--ds-pill-bg, #181920);
  border: 1px solid rgba(239, 68, 68, 0.35);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.12);
  padding: 0;
  justify-content: flex-start;
}

.ds-mic.ds-phase-idle:hover,
.ds-mic.ds-phase-idle.ds-popover-open {
  background: #20222c;
  border-color: rgba(239, 68, 68, 0.72);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.24);
}

.ds-mic.ds-phase-idle .ds-idle-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 100%;
  border-radius: 9999px 0 0 9999px;
  background: transparent;
  border: none;
  box-shadow: none;
  color: var(--text-secondary, #cbd5e1);
  cursor: pointer;
  padding: 0 0 0 2px;
  transition: background 0.15s ease, color 0.15s ease;
}

.ds-mic.ds-phase-idle .ds-idle-icon:hover {
  background: rgba(239, 68, 68, 0.16);
  color: #ffffff;
}

.ds-mic.ds-phase-idle .ds-idle-icon:focus-visible {
  outline-offset: -2px;
}

.ds-mic-split-divider {
  width: 1px;
  height: 18px;
  background: rgba(255, 255, 255, 0.12);
  flex-shrink: 0;
}

.ds-mic-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 100%;
  padding: 0 11px 0 8px;
  border: none;
  border-radius: 0 9999px 9999px 0;
  background: transparent;
  color: var(--text-secondary, #cbd5e1);
  font-size: 12px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
  box-sizing: border-box;
}

.ds-mic-mode-btn:hover,
.ds-mic-mode-btn[aria-expanded="true"] {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.ds-mic-mode-btn:focus-visible {
  outline: 2px solid var(--focus-ring, #4a90e2);
  outline-offset: -2px;
}

.ds-mic-mode-btn.ds-mic-mode-raw {
  color: var(--text-muted, #94a3b8);
}

.ds-mic-mode-btn.ds-mic-mode-raw:hover,
.ds-mic-mode-btn.ds-mic-mode-raw[aria-expanded="true"] {
  color: #e2e8f0;
}

.ds-mic-mode-sparkle {
  font-size: 11px;
  line-height: 1;
  flex-shrink: 0;
}

.ds-mic-mode-label {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ds-mic-mode-caret {
  font-size: 10px;
  opacity: 0.72;
  flex-shrink: 0;
}

/* Composer Upward Popover */
.ds-mic-popover {
  position: absolute;
  bottom: calc(100% + 8px);
  right: 0;
  width: 272px;
  padding: 12px;
  border-radius: 10px;
  background: var(--bg-panel, #1e2028);
  border: 1px solid var(--border-strong, rgba(255, 255, 255, 0.14));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(0, 0, 0, 0.25);
  color: var(--text-primary, #e6edf3);
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 1000;
  box-sizing: border-box;
  text-align: left;
  animation: ds-popover-enter 0.14s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes ds-popover-enter {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.ds-mic-popover-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.ds-mic-popover-toggle-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary, #e6edf3);
}

.ds-mic-popover-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  transition: opacity 0.15s ease;
}

.ds-mic-popover-field.disabled {
  opacity: 0.48;
}

.ds-mic-popover-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted, #94a3b8);
}

.ds-mic-popover-model-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.ds-mic-popover-select {
  flex: 1;
  min-width: 0;
  width: 100%;
  height: 30px;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: var(--bg-base, #14161c);
  color: var(--text-primary, #e6edf3);
  font-size: 12px;
  font-family: inherit;
  outline: none;
  cursor: pointer;
  box-sizing: border-box;
  color-scheme: dark;
}

.ds-mic-popover-select:hover:not(:disabled) {
  border-color: rgba(255, 255, 255, 0.28);
}

.ds-mic-popover-select:focus-visible {
  border-color: var(--focus-ring, #4a90e2);
  box-shadow: 0 0 0 1px var(--focus-ring, #4a90e2);
}

.ds-mic-popover-select:disabled {
  cursor: not-allowed;
}

.ds-mic-popover-select option,
.ds-mic-popover-select optgroup {
  background: var(--bg-panel, #1e2028);
  color: var(--text-primary, #e6edf3);
}

.ds-mic-popover-refresh {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: var(--bg-base, #14161c);
  color: var(--text-muted, #94a3b8);
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 0;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.ds-mic-popover-refresh:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.28);
  color: #ffffff;
}

.ds-mic-popover-refresh:disabled {
  cursor: not-allowed;
}

.ds-mic-popover-error {
  font-size: 11px;
  line-height: 1.35;
  color: var(--danger-color, #f87171);
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.28);
  border-radius: 6px;
  padding: 5px 8px;
}

.ds-settings-inline-error {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--danger-color, #f87171);
  margin-top: 2px;
}

.ds-mic-popover-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 11px;
}

.ds-mic-popover-speech {
  color: var(--text-muted, #94a3b8);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.ds-mic-popover-settings-btn {
  background: transparent;
  border: none;
  color: var(--accent, #60a5fa);
  font-size: 11.5px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 4px;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease;
}

.ds-mic-popover-settings-btn:hover {
  background: rgba(96, 165, 250, 0.12);
  color: #93c5fd;
}

.ds-mic-popover-settings-btn:focus-visible {
  outline: 2px solid var(--focus-ring, #4a90e2);
  outline-offset: 1px;
}

/* 2. Starting Oval: extends smoothly */
.ds-mic.ds-phase-starting {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(234, 179, 8, 0.45);
  box-shadow: 0 0 14px rgba(234, 179, 8, 0.15);
  padding: 0 4px 0 10px;
  gap: 10px;
}

/* 3. Recording / Listening Oval: extends with red glow */
.ds-mic.ds-phase-recording {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(239, 68, 68, 0.45);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.18), 0 4px 16px rgba(0, 0, 0, 0.4);
  padding: 0 4px 0 10px;
  gap: 10px;
}

/* 4. Processing Oval */
.ds-mic.ds-phase-processing {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(56, 189, 248, 0.4);
  box-shadow: 0 0 14px rgba(56, 189, 248, 0.15);
  padding: 0 6px 0 10px;
  gap: 10px;
}

/* 5. Notice Oval: same control showing completion */
.ds-mic.ds-has-notice {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(34, 197, 94, 0.45);
  box-shadow: 0 0 16px rgba(34, 197, 94, 0.15);
  padding: 0 14px 0 12px;
  gap: 8px;
  cursor: pointer;
}

.ds-mic.ds-has-notice:hover {
  border-color: rgba(34, 197, 94, 0.75);
  background: rgba(34, 197, 94, 0.08);
}

.ds-notice-content {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  animation: ds-notice-enter 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.ds-notice-check {
  color: #4ade80;
  font-weight: 700;
  font-size: 13px;
}

@keyframes ds-notice-enter {
  from { opacity: 0; transform: scale(0.96) translateX(-3px); }
  to { opacity: 1; transform: scale(1) translateX(0); }
}

/* Flex ordering for active pill children */
.ds-mic-active .ds-pill-timer-badge {
  order: 1;
}

.ds-mic-active .ds-pill-center {
  order: 2;
}

.ds-mic-active .ds-mic-button.ds-pill-btn-stop {
  order: 3;
}

.ds-mic-active .ds-pill-btn-cancel {
  order: 4;
}

/* Timer Badge */
.ds-pill-timer-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 9999px;
  padding: 2px 8px 2px 6px;
}

.ds-pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--danger-color, #ef4444);
  box-shadow: 0 0 8px var(--danger-color, #ef4444);
  animation: ds-pulse-dot 1.4s ease-in-out infinite;
}

.ds-pill-dot-starting {
  background: #eab308;
  box-shadow: 0 0 8px #eab308;
}

@keyframes ds-pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.85); }
}

.ds-pill-timer-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  color: #f8fafc;
  letter-spacing: 0.02em;
}

/* Center area */
.ds-pill-center {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.ds-pill-waveform {
  display: inline-flex;
  align-items: center;
  gap: 2.5px;
  height: 16px;
}

.ds-pill-waveform-bar {
  width: 3px;
  background: #38bdf8;
  border-radius: 9999px;
  box-shadow: 0 0 6px rgba(56, 189, 248, 0.4);
  transition: height 0.08s ease;
  min-height: 3px;
  height: 5px;
}

.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(1) { animation: ds-wave 0.8s ease-in-out infinite alternate; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(2) { animation: ds-wave 0.6s ease-in-out infinite alternate 0.15s; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(3) { animation: ds-wave 0.7s ease-in-out infinite alternate 0.3s; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(4) { animation: ds-wave 0.5s ease-in-out infinite alternate 0.2s; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(5) { animation: ds-wave 0.9s ease-in-out infinite alternate 0.05s; }

@keyframes ds-wave {
  0% { height: 4px; }
  100% { height: 14px; }
}

.ds-pill-status {
  font-size: 13px;
  font-weight: 500;
  color: #e2e8f0;
  white-space: nowrap;
}

.ds-mic-quiet-warning {
  font-size: 11px;
  color: #fbbf24;
}

/* Stop button inside active pill */
.ds-mic-button.ds-pill-btn-stop {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(239, 68, 68, 0.22);
  border: 1px solid rgba(239, 68, 68, 0.55);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #f87171;
  padding: 0;
  transition: all 0.15s ease;
}

.ds-mic-button.ds-pill-btn-stop:hover {
  background: rgba(239, 68, 68, 0.38);
  border-color: rgba(239, 68, 68, 0.8);
  color: #ffffff;
  transform: scale(1.05);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.4);
}

/* Cancel button inside active pill */
.ds-pill-btn-cancel {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.06);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #94a3b8;
  padding: 0;
  transition: all 0.15s ease;
}

.ds-pill-btn-cancel:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #f1f5f9;
  transform: scale(1.05);
}

/* Spinner */
.ds-mic-spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: ds-spin 0.8s linear infinite;
  vertical-align: middle;
}

@keyframes ds-spin {
  to { transform: rotate(360deg); }
}

/* Error styles */
.ds-mic.ds-phase-error {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(239, 68, 68, 0.7);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.25);
  padding: 0 10px 0 6px;
  gap: 6px;
}

.ds-mic.ds-phase-error .ds-idle-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: transparent;
  border: none;
  color: var(--text-secondary, #cbd5e1);
  cursor: pointer;
  padding: 0;
}

.ds-mic.ds-phase-error .ds-idle-icon:hover {
  color: #ffffff;
}

.ds-mic-error {
  color: var(--danger-color, #ef4444);
}

@media (prefers-reduced-motion: reduce) {
  .ds-pill-waveform.animated .ds-pill-waveform-bar { animation: none; height: 8px; }
  .ds-pill-waveform-bar { transition: none; }
  .ds-mic-spinner { animation: none; }
  .ds-mic-popover { animation: none; }
}


/* ==========================================================================
   Draft Studio - Zana Native Vertical Stack (Input Top, Output Bottom)
   ========================================================================== */

:root {
  --ds-bg-base: var(--bg-base, #1e1e1e);
  --ds-bg-panel: var(--bg-panel, #252526);
  --ds-bg-header: var(--bg-header, #202021);
  --ds-bg-subtle: rgba(255, 255, 255, 0.04);
  --ds-bg-hover: var(--bg-hover, rgba(255, 255, 255, 0.06));
  --ds-bg-active: rgba(255, 255, 255, 0.1);
  --ds-border: var(--border, rgba(255, 255, 255, 0.08));
  --ds-border-strong: var(--border-strong, rgba(255, 255, 255, 0.16));
  --ds-text: var(--text-primary, #e6edf3);
  --ds-text-muted: var(--text-muted, #8a8a8a);
  --ds-accent: var(--accent, #007acc);
  --ds-accent-hover: #0098ff;
  --ds-danger: var(--danger, #e5534b);
  --ds-warn: #d29922;
  --ds-success: var(--success, #3fb950);
  --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
  --ds-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
}

.ds-root {
  display: flex !important;
  flex-direction: column !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
  background: var(--ds-bg-base) !important;
  color: var(--ds-text) !important;
  font-family: var(--ds-font) !important;
  font-size: 13px !important;
  overflow: hidden !important;
  position: relative !important;
  box-sizing: border-box !important;
}

.ds-root *, .ds-root *::before, .ds-root *::after {
  box-sizing: border-box !important;
}

/* \u2500\u2500\u2500 Top Studio Toolbar \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-toolbar {
  height: 40px !important;
  background: var(--ds-bg-header) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  padding: 0 14px !important;
  gap: 12px !important;
  flex-shrink: 0 !important;
  z-index: 10 !important;
}

.ds-brand {
  font-size: 13px !important;
  font-weight: 600 !important;
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  color: var(--ds-text) !important;
}

.ds-brand-badge {
  font-size: 11px !important;
  background: var(--ds-bg-subtle) !important;
  border: 1px solid var(--ds-border) !important;
  padding: 1px 6px !important;
  border-radius: 4px !important;
  color: var(--ds-text-muted) !important;
}

.ds-spacer {
  flex: 1 !important;
}

/* \u2500\u2500\u2500 Zana Native Button Styles \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-btn {
  appearance: none !important;
  border: 1px solid var(--ds-border-strong) !important;
  background: var(--ds-bg-panel) !important;
  color: var(--ds-text) !important;
  border-radius: 4px !important;
  padding: 4px 10px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  cursor: pointer !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  height: 28px !important;
  font-family: inherit !important;
  transition: all 0.12s ease !important;
  white-space: nowrap !important;
}

.ds-btn:hover:not(:disabled) {
  background: var(--ds-bg-hover) !important;
  border-color: var(--ds-text-muted) !important;
}

.ds-btn:disabled {
  opacity: 0.45 !important;
  cursor: default !important;
}

.ds-btn-primary {
  background: var(--ds-accent) !important;
  border-color: var(--ds-accent) !important;
  color: #ffffff !important;
  font-weight: 600 !important;
}

.ds-btn-primary:hover:not(:disabled) {
  background: var(--ds-accent-hover) !important;
  border-color: var(--ds-accent-hover) !important;
}

.ds-btn-success {
  background: #238636 !important;
  border-color: rgba(255, 255, 255, 0.2) !important;
  color: #ffffff !important;
  font-weight: 600 !important;
}

.ds-btn-success:hover:not(:disabled) {
  background: #2ea043 !important;
}

.ds-btn-danger {
  background: rgba(229, 83, 75, 0.15) !important;
  border-color: var(--ds-danger) !important;
  color: #fca5a5 !important;
}

.ds-btn-danger:hover:not(:disabled) {
  background: rgba(229, 83, 75, 0.25) !important;
}

.ds-btn-sm {
  height: 24px !important;
  padding: 2px 8px !important;
  font-size: 11px !important;
}

/* \u2500\u2500\u2500 Main Workspace Layout \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-workspace {
  flex: 1 !important;
  display: flex !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* \u2500\u2500\u2500 Left Sidebar: Audio & Refinement Config \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-sidebar {
  width: 290px !important;
  background: var(--ds-bg-panel) !important;
  border-right: 1px solid var(--ds-border) !important;
  display: flex !important;
  flex-direction: column !important;
  overflow-y: auto !important;
  flex-shrink: 0 !important;
}

.ds-section {
  padding: 12px 14px !important;
  border-bottom: 1px solid var(--ds-border) !important;
}

.ds-section-title {
  font-size: 11px !important;
  font-weight: 600 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.05em !important;
  color: var(--ds-text-muted) !important;
  margin-bottom: 8px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
}

/* Model Select Dropdown */
.ds-select {
  appearance: none !important;
  -webkit-appearance: none !important;
  width: 100% !important;
  height: 30px !important;
  background: var(--ds-bg-base) !important;
  color: var(--ds-text) !important;
  border: 1px solid var(--ds-border-strong) !important;
  border-radius: 4px !important;
  padding: 4px 28px 4px 8px !important;
  font-size: 12px !important;
  font-family: inherit !important;
  cursor: pointer !important;
  outline: none !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a8a8a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") !important;
  background-repeat: no-repeat !important;
  background-position: right 8px center !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.ds-select:hover:not(:disabled) {
  border-color: var(--ds-accent) !important;
}

.ds-select:focus-visible {
  border-color: var(--ds-accent) !important;
  box-shadow: 0 0 0 1px var(--ds-accent) !important;
}

/* Dictation Card */
.ds-dictation-card {
  background: var(--ds-bg-base) !important;
  border: 1px solid var(--ds-border) !important;
  border-radius: 5px !important;
  padding: 10px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}

.ds-mic-btn {
  height: 32px !important;
  border-radius: 4px !important;
  border: 1px solid var(--ds-danger) !important;
  background: rgba(229, 83, 75, 0.12) !important;
  color: #fca5a5 !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 7px !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
}

.ds-mic-btn:hover {
  background: rgba(229, 83, 75, 0.22) !important;
}

.ds-mic-btn.recording {
  background: var(--ds-danger) !important;
  color: #fff !important;
  animation: ds-pulse 1.5s infinite !important;
}

@keyframes ds-pulse {
  0% { box-shadow: 0 0 0 0 rgba(229, 83, 75, 0.5); }
  70% { box-shadow: 0 0 0 6px rgba(229, 83, 75, 0); }
  100% { box-shadow: 0 0 0 0 rgba(229, 83, 75, 0); }
}

.ds-audio-meter {
  height: 6px !important;
  background: rgba(255, 255, 255, 0.06) !important;
  border-radius: 3px !important;
  overflow: hidden !important;
}

.ds-audio-bar {
  height: 100% !important;
  width: 0% !important;
  background: #3fb950 !important;
  border-radius: 3px !important;
  transition: width 0.1s linear !important;
}

/* Presets List */
.ds-presets-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 5px !important;
}

.ds-preset-item {
  background: var(--ds-bg-base) !important;
  border: 1px solid var(--ds-border) !important;
  border-radius: 4px !important;
  padding: 7px 9px !important;
  cursor: pointer !important;
  transition: all 0.12s ease !important;
  text-align: left !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
}

.ds-preset-item:hover {
  border-color: var(--ds-border-strong) !important;
  background: var(--ds-bg-hover) !important;
}

.ds-preset-item.active {
  border-color: var(--ds-accent) !important;
  background: color-mix(in srgb, var(--ds-accent) 14%, transparent) !important;
}

.ds-preset-header {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
}

.ds-preset-name {
  font-size: 12px !important;
  font-weight: 600 !important;
  color: var(--ds-text) !important;
}

.ds-preset-desc {
  font-size: 11px !important;
  color: var(--ds-text-muted) !important;
  line-height: 1.3 !important;
}

/* Custom Instructions Input */
.ds-instructions-input {
  width: 100% !important;
  background: var(--ds-bg-base) !important;
  border: 1px solid var(--ds-border-strong) !important;
  border-radius: 4px !important;
  color: var(--ds-text) !important;
  padding: 7px 9px !important;
  font-size: 12px !important;
  font-family: inherit !important;
  resize: vertical !important;
  min-height: 65px !important;
  outline: none !important;
  line-height: 1.4 !important;
}

.ds-instructions-input:focus {
  border-color: var(--ds-accent) !important;
  box-shadow: 0 0 0 1px var(--ds-accent) !important;
}

/* \u2500\u2500\u2500 Vertical Stack: Input (Top) & Output (Bottom) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-stack-workspace {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  min-width: 0 !important;
  background: var(--ds-bg-base) !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* Spec Title Sub-header */
.ds-stack-header {
  padding: 7px 16px !important;
  background: var(--ds-bg-header) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  gap: 12px !important;
  flex-shrink: 0 !important;
}

.ds-title-field {
  flex: 1 !important;
  background: transparent !important;
  border: none !important;
  outline: none !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  color: var(--ds-text) !important;
  font-family: inherit !important;
  padding: 2px 4px !important;
}

.ds-title-field:focus {
  background: var(--ds-bg-panel) !important;
  border-radius: 3px !important;
  box-shadow: 0 0 0 1px var(--ds-border-strong) !important;
}

/* Vertical Panes Container */
.ds-vertical-panes {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* TOP PANE: Raw Input */
.ds-section-input {
  flex: 0 0 42% !important;
  display: flex !important;
  flex-direction: column !important;
  min-height: 140px !important;
  background: var(--ds-bg-base) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  position: relative !important;
}

/* MIDDLE ACTION BAR */
.ds-mid-action-bar {
  height: 36px !important;
  background: var(--ds-bg-header) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 0 14px !important;
  flex-shrink: 0 !important;
  z-index: 5 !important;
}

.ds-mid-info {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  font-size: 11px !important;
  color: var(--ds-text-muted) !important;
}

.ds-mid-actions {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
}

/* BOTTOM PANE: Refined Output */
.ds-section-output {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  min-height: 180px !important;
  background: var(--ds-bg-base) !important;
  position: relative !important;
  overflow: hidden !important;
}

/* Pane Headers */
.ds-pane-header {
  height: 32px !important;
  background: var(--ds-bg-panel) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  padding: 0 14px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  font-size: 12px !important;
  flex-shrink: 0 !important;
}

.ds-pane-title {
  display: flex !important;
  align-items: center !important;
  gap: 7px !important;
  font-weight: 600 !important;
}

.ds-badge {
  font-size: 10px !important;
  font-weight: 600 !important;
  text-transform: uppercase !important;
  padding: 1px 6px !important;
  border-radius: 3px !important;
  letter-spacing: 0.04em !important;
}

.ds-badge-input {
  background: rgba(255, 255, 255, 0.08) !important;
  color: var(--ds-text-muted) !important;
}

.ds-badge-output {
  background: rgba(63, 185, 80, 0.15) !important;
  color: #7ee787 !important;
  border: 1px solid rgba(63, 185, 80, 0.3) !important;
}

.ds-pane-actions {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}

/* Textarea & Output Body */
.ds-input-textarea {
  width: 100% !important;
  height: 100% !important;
  background: transparent !important;
  color: var(--ds-text) !important;
  border: none !important;
  outline: none !important;
  padding: 12px 16px !important;
  font-size: 13.5px !important;
  line-height: 1.6 !important;
  font-family: var(--ds-font) !important;
  resize: none !important;
  overflow-y: auto !important;
}

.ds-input-textarea::placeholder {
  color: #64748b !important;
}

.ds-output-scroll {
  width: 100% !important;
  height: 100% !important;
  overflow-y: auto !important;
  padding: 14px 16px !important;
  font-size: 13.5px !important;
  line-height: 1.6 !important;
  white-space: pre-wrap !important;
  user-select: text !important;
  font-family: var(--ds-font) !important;
}

.ds-output-empty {
  height: 100% !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 10px !important;
  color: var(--ds-text-muted) !important;
  text-align: center !important;
  padding: 24px !important;
}

/* Diff Tokens */
.ds-diff-added {
  background: rgba(46, 160, 67, 0.22) !important;
  color: #7ee787 !important;
  padding: 1px 3px !important;
  border-radius: 3px !important;
}

.ds-diff-removed {
  background: rgba(229, 83, 75, 0.22) !important;
  color: #fca5a5 !important;
  text-decoration: line-through !important;
  padding: 1px 3px !important;
  border-radius: 3px !important;
}

.ds-diff-unchanged {
  color: var(--ds-text) !important;
}

/* \u2500\u2500\u2500 Bottom Status Bar \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-statusbar {
  height: 26px !important;
  background: var(--ds-bg-header) !important;
  border-top: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  padding: 0 14px !important;
  font-size: 11px !important;
  color: var(--ds-text-muted) !important;
  gap: 16px !important;
  flex-shrink: 0 !important;
}

.ds-status-item {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
}

.ds-kbd {
  background: var(--ds-bg-panel) !important;
  border: 1px solid var(--ds-border-strong) !important;
  padding: 1px 4px !important;
  border-radius: 3px !important;
  font-size: 10px !important;
  font-family: var(--ds-mono) !important;
}

/* \u2500\u2500\u2500 Studio Settings: Dictionary, Microphone & Sound Cues \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-dict-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
.ds-dict-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.ds-dict-input {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 6px 12px;
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
  border-radius: 8px;
  color: var(--text-primary, #e2e8f0);
  font-size: 12px;
  font-family: inherit;
  outline: none;
  color-scheme: dark;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.ds-dict-input:hover:not(:disabled) {
  border-color: var(--ds-text-subtle, #64748b);
}
.ds-dict-input:focus {
  border-color: var(--ds-accent, #3b82f6);
  box-shadow: 0 0 0 1px var(--ds-accent, #3b82f6);
}
.ds-dict-input::placeholder {
  color: var(--ds-text-subtle, #64748b);
}
.ds-dict-input:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.ds-dict-add-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 8px;
  font-weight: 600;
  flex-shrink: 0;
}
.ds-dict-well {
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
  border-radius: 8px;
  padding: 12px;
  min-height: 54px;
  display: flex;
  align-items: center;
}
.ds-dict-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  list-style: none;
  margin: 0;
  padding: 0;
}
.ds-dict-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 12px;
  border-radius: 9999px;
  background: var(--ds-panel-bg, #181b20);
  border: 1px solid var(--ds-border, #2a2e37);
  color: var(--text-primary, #e2e8f0);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  max-width: 100%;
  transition: border-color 0.15s, background-color 0.15s;
}
.ds-dict-pill:hover {
  border-color: var(--ds-text-subtle, #64748b);
  background: rgba(255, 255, 255, 0.04);
}
.ds-dict-pill-text {
  overflow-wrap: anywhere;
  word-break: break-word;
}
.ds-dict-pill-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 9999px;
  background: transparent;
  color: var(--ds-text-muted, #94a3b8);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.15s, color 0.15s;
}
.ds-dict-pill-remove:hover {
  background: rgba(239, 68, 68, 0.18);
  color: #fca5a5;
}
.ds-dict-pill-remove:focus-visible {
  outline: 1px solid var(--ds-accent, #3b82f6);
  outline-offset: 1px;
}
.ds-dict-empty {
  font-size: 12px;
  color: var(--ds-text-subtle, #64748b);
}
.ds-dict-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
}
.ds-dict-count {
  font-size: 11px;
  color: var(--ds-text-muted, #94a3b8);
}
.ds-dict-clear-btn {
  border-radius: 9999px;
  padding: 4px 12px;
  font-size: 11px;
}
.ds-mic-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.ds-mic-row .ds-select {
  flex: 1;
  min-width: 0;
}
.ds-audio-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--ds-text-muted, #94a3b8);
  line-height: 1.4;
}
.ds-audio-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #3fb950;
  flex-shrink: 0;
}
.ds-audio-dot.warn {
  background: #d29922;
}
.ds-toggle-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
}
.ds-toggle-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ds-toggle-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary, #e2e8f0);
}
.ds-switch {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 9999px;
  background: #2d3340;
  border: 1px solid var(--ds-border, #2a2e37);
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: background-color 0.16s, border-color 0.16s;
}
.ds-switch[aria-checked="true"] {
  background: var(--ds-accent, #3b82f6);
  border-color: var(--ds-accent, #3b82f6);
}
.ds-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  transition: transform 0.16s;
}
.ds-switch[aria-checked="true"]::after {
  transform: translateX(16px);
}
.ds-switch:focus-visible {
  outline: 2px solid var(--ds-accent, #3b82f6);
  outline-offset: 2px;
}
.ds-volume-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
  transition: opacity 0.15s;
}
.ds-volume-card.disabled {
  opacity: 0.48;
}
.ds-volume-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ds-volume-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ds-volume-slider {
  flex: 1;
  accent-color: var(--ds-accent, #3b82f6);
  cursor: pointer;
  height: 4px;
}
.ds-volume-slider:disabled {
  cursor: not-allowed;
}
.ds-volume-pct {
  min-width: 38px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary, #e2e8f0);
}

/* \u2500\u2500\u2500 Visibility Settings \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-vis-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--text-primary, #e2e8f0);
}
.ds-vis-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.ds-vis-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}
.ds-vis-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-muted, #94a3b8);
}
.ds-vis-status-slot {
  min-width: 56px;
  text-align: right;
}
.ds-vis-status {
  font-size: 11px;
  color: var(--text-muted, #94a3b8);
}
.ds-vis-error {
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 12px;
}
.ds-vis-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ds-vis-help {
  color: var(--text-muted, #94a3b8);
}
.ds-vis-note {
  margin: 0;
  font-size: 11px;
  color: var(--text-muted, #94a3b8);
}
`;var Yn="zcc-ext-draft-studio-styles";function se(){if(typeof document>"u")return;let e=document.getElementById(Yn);e||(e=document.createElement("style"),e.id=Yn,document.head.appendChild(e)),e.textContent!==on&&(e.textContent=on)}var $={FREE_OR_LOCAL:0,NANO:10,FLASH_LITE:12,MINI:20,SPARK:22,FLASH:25,LIGHTWEIGHT:28,OPEN_WEIGHT:32,HAIKU:35,REASONING_MINI:42,NEUTRAL_DEFAULT:50,STANDARD_GPT:60,CODEX:62,PRO:65,SONNET:70,REASONING_FULL:75,FLAGSHIP_PRO:85,OPUS:95},yr=[{pattern:/(?:^|[:\s-])free(?=$|[\s)\]])|\bollama\b|\b:local\b/,rank:$.FREE_OR_LOCAL},{pattern:/\bnano\b/,rank:$.NANO},{pattern:/\bflash[- ]?lite\b/,rank:$.FLASH_LITE},{pattern:/\bo[134][- ]mini\b/,rank:$.REASONING_MINI},{pattern:/\bmini\b/,rank:$.MINI},{pattern:/\bspark\b/,rank:$.SPARK},{pattern:/\bflash\b/,rank:$.FLASH},{pattern:/\b(?:lite|light|micro|tiny|small|instant)\b/,rank:$.LIGHTWEIGHT},{pattern:/\bhaiku\b/,rank:$.HAIKU},{pattern:/\bopus\b/,rank:$.OPUS},{pattern:/\b(?:codex[- ]max|ultra|heavy|max)\b/,rank:$.FLAGSHIP_PRO},{pattern:/\b(?:gpt|o[134])[a-z0-9.-]*[- ]pro\b/,rank:$.FLAGSHIP_PRO},{pattern:/\bsonnet\b/,rank:$.SONNET},{pattern:/\b(?:o1|o3|o4)\b/,rank:$.REASONING_FULL},{pattern:/\bpro\b/,rank:$.PRO},{pattern:/\bcodex\b/,rank:$.CODEX},{pattern:/\bgpt[- ]?\d/,rank:$.STANDARD_GPT},{pattern:/\bdeepseek[- ]?(?:r1|reasoner)\b/,rank:$.REASONING_MINI},{pattern:/\b(?:deepseek|llama|qwen|gemma|mistral)\b/,rank:$.OPEN_WEIGHT}];function Kn(e){let o=`${e.id} ${e.label??""}`.toLowerCase().replace(/[_/]+/g," ");for(let n of yr)if(n.pattern.test(o))return n.rank;return $.NEUTRAL_DEFAULT}function xr(e,t){let o=Kn(e)-Kn(t);return o!==0?o:(e.label||e.id).localeCompare(t.label||t.id,void 0,{sensitivity:"base",numeric:!0})}function rn(e){return[...e].sort(xr)}var Sr={"assistant:assistant":"assistant"};function wr(e,t){return[...e].sort((o,n)=>t(o).localeCompare(t(n),void 0,{sensitivity:"base",numeric:!0}))}function qn(e,t){let o=e.toLowerCase();return!!(t.providerId&&o===t.providerId.toLowerCase()||t.familyId&&o.includes(t.familyId.toLowerCase()))}function Er(e){return Bn.map(t=>{let o=qn(t.id,e);return{...t,isComposerMatch:o,models:rn(t.models).map(n=>({...n,isComposerMatch:o}))}})}function Tr(e,t){let o=qn(e.providerId,t),n=rn(e.models).map(r=>({id:r.id,key:Sr[`${e.providerId}:${r.id}`]??r.id,label:r.label||r.id,providerId:e.providerId,isComposerMatch:o}));return{id:e.providerId,displayName:e.displayName||e.providerId,isComposerMatch:o,error:e.error??null,models:n}}function St(e,t){let o=(e??[]).filter(r=>Array.isArray(r.models)&&r.models.length>0),n=o.length===0?Er(t):o.map(r=>Tr(r,t));return wr(n,r=>r.displayName||r.id)}function wt(e,t,o){let n=He(t),r=typeof o=="string"?o.trim():"",s=e.find(a=>a.id===n);if(s){let a=r?s.models.find(c=>c.id===r||c.key===r):s.models[0];if(a)return{providerId:s.id,providerDisplayName:s.displayName,modelId:a.id,modelLabel:a.label,encodedValue:Se(s.id,a.key||a.id),isCustomOption:!1};let l=r||s.id;return{providerId:s.id,providerDisplayName:s.displayName,modelId:l,modelLabel:r||Ce(s.id,r),encodedValue:Se(s.id,l),isCustomOption:!0}}let d=r||n;return{providerId:n,providerDisplayName:n==="assistant"?"Zana Assistant":n,modelId:d,modelLabel:r||Ce(n,r),encodedValue:Se(n,d),isCustomOption:!0}}var Ir=["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/mp4"];var ne=class extends Error{code;constructor(t,o){super(o),this.name="RecordingError",this.code=t}};function Rr(e){return Ir.find(t=>e(t))??null}var Cr="audio/webm";function Zn(){return{getUserMedia:e=>navigator.mediaDevices.getUserMedia(e),createRecorder:(e,t)=>new MediaRecorder(e,t?{mimeType:t}:void 0),isTypeSupported:e=>typeof MediaRecorder<"u"&&MediaRecorder.isTypeSupported(e)}}async function Pr(e,t){let o=t&&t!=="default"?t:void 0,n=o?{audio:{deviceId:{exact:o}}}:{audio:!0};try{return await e.getUserMedia(n)}catch(r){let s=r instanceof Error?r.name:"";if(s==="NotAllowedError"||s==="SecurityError")throw new ne("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.");if(o&&(s==="OverconstrainedError"||s==="NotFoundError"))try{return await e.getUserMedia({audio:!0})}catch(d){let a=d instanceof Error?d.name:"";if(a==="NotAllowedError"||a==="SecurityError")throw new ne("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.")}throw new ne("MIC_UNAVAILABLE","No microphone is available. Connect one and try again.")}}function sn(e){return new Promise((t,o)=>{let n=new FileReader;n.onload=()=>{let r=typeof n.result=="string"?n.result:"";t(r.slice(r.indexOf(",")+1))},n.onerror=()=>o(new ne("RECORDING_FAILED","The recording could not be read.")),n.readAsDataURL(e)})}async function Ar(e,t){let o=new Blob(e,{type:t});return{base64:await sn(o),mimeType:o.type||t}}function Mr(e,t){if(!(e>0&&Number.isFinite(e)))return()=>{};let o=setTimeout(t,e);return()=>clearTimeout(o)}var Dr="That recording is too large to transcribe. Keep dictation shorter and try again.";function kr(e,t){let o=Math.max(t,e),n=[],r=0,s=!1;return{chunks:n,get overflowed(){return s},add(d){return d.size===0||s?"ignored":r+d.size>o?(s=!0,"overflow"):(n.push(d),r+=d.size,r>=e?"limit-reached":"accepted")}}}function Nr(e,t){let o=new Promise((n,r)=>{e.onstop=()=>n(),e.onerror=()=>{let s=new ne("RECORDING_FAILED","Recording stopped unexpectedly. Try again.");t(s),r(s)}});return o.catch(()=>{}),o}function Lr(e,t,o,n){let r=Nr(e,n);return e.ondataavailable=s=>{let d=t.add(s.data);(d==="limit-reached"||d==="overflow")&&o()},e.start(1e3),r}async function _r(e,t,o,n){try{await e}finally{t()}if(o.overflowed)throw new ne("RECORDING_FAILED",Dr);return Ar(o.chunks,n)}function Or(e){let t=()=>{};return{stopRecorder(){t(),e.state!=="inactive"&&e.stop()},armTimer(o,n){t=Mr(o,n)}}}function Hr(e,t){let o=null;return{attach(n){o=n},detach(){o=null},autoStop(){e();let n=o?.onAutoStop;o&&(o.onAutoStop=void 0),n?.()},fail(n){e(),t();let r=o?.onError;o=null,r?.(n)}}}function jr(e,t,o,n){let r=kr(n.maxBytes??9437184,n.hardMaxBytes??10485760),{stopRecorder:s,armTimer:d}=Or(e),a=Hr(s,t);d(n.maxDurationMs??12e4,a.autoStop);let l=Lr(e,r,a.autoStop,a.fail),c={onError:n.onError,onAutoStop:n.onAutoStop,async stop(){s();try{return await _r(l,t,r,e.mimeType||o)}finally{a.detach()}},cancel(){s(),t(),a.detach()}};return a.attach(c),c}var Me=e=>Fr(Zn(),e);async function Fr(e=Zn(),t={}){let o=await Pr(e,t.deviceId),n=Ur(o),r=o.getTracks(),s,d=()=>{for(let a of r)s&&a.removeEventListener?.("ended",s);n?.close(),r.forEach(a=>a.stop())};try{let a=Rr(e.isTypeSupported)??Cr,l=e.createRecorder(o,a),c=jr(l,d,a,t);return c.getAudioLevel=()=>n?.level()??null,s=()=>{let u=c.onError;c.cancel(),u?.(new ne("MIC_UNAVAILABLE","Microphone disconnected. Check your device and try again."))},r.forEach(u=>u.addEventListener?.("ended",s)),c}catch(a){throw d(),a instanceof ne?a:new ne("RECORDING_FAILED",a instanceof Error?a.message:"The recording could not be started.")}}function Ur(e){let t;try{t=new AudioContext;let o=t.createMediaStreamSource(e),n=t.createAnalyser();n.fftSize=256,o.connect(n);let r=new Uint8Array(n.fftSize),s=t,d=!1;return{level(){if(s.state&&s.state!=="running")return null;n.getByteTimeDomainData(r);let a=r.reduce((l,c)=>l+((c-128)/128)**2,0)/r.length;return Math.min(1,Math.sqrt(a)*5)},close(){d||(d=!0,o.disconnect(),s.close().catch(a=>console.error("Draft Studio audio meter cleanup failed",a)))}}}catch(o){return t&&t.close().catch(n=>console.error("Draft Studio audio meter cleanup failed",n)),console.warn("Draft Studio audio meter unavailable",o),null}}var Be="draft-studio";function Vr(e){return Be}function zr(){try{let e=In;return typeof e=="function"?e:void 0}catch{return}}function Br(){try{return typeof Ut=="function"?Ut():null}catch{return null}}function ge(){try{return typeof Bt=="function"?Bt():null}catch{return null}}function $e(){try{return typeof Vt=="function"?Vt():null}catch{return null}}function Ge(){try{return typeof zt=="function"?zt():null}catch{return null}}function Xn(){try{return typeof Je=="function"?Je():null}catch{return null}}function an(){try{return typeof Xe=="function"?Xe():null}catch{return null}}function Jn(e){let t=an(),o=x(t);o.current=t;let n=x(e);return n.current=e,N(()=>({async call(r,s){let d=zr(),a=s!==void 0,l=async()=>{if(!d)throw new Error("Draft Studio RPC is unavailable in this environment.");return a?await d(Be,r,s):await d(Be,r)};if(n.current&&n.current!==Be&&d)return l();let c=o.current;if(c)try{return a?await c.call(r,s):await c.call(r)}catch(u){if(d&&u instanceof Error&&/unknown rpc/i.test(u.message))return l();throw u}return l()}}),[])}function Q(e,t){try{typeof Ft=="function"&&Ft(e,t)}catch{}}function We(){let t=Br()?.values,o=Kt(t),[n,r]=b(null);return A(()=>{r(null)},[o.showInProjects,o.composerMicEnabled,o.legacyMicScope]),Q(ut,s=>{s&&typeof s=="object"&&r(Kt(s))}),n??o}async function Et(e,t){if(typeof jt!="function")throw new Error("Plugin settings API is unavailable in this environment.");await jt(Vr(e),t)}var G="default";function $r(e){if(typeof e!="string")return G;let t=e.trim().slice(0,256);return!t||t===G?G:t}function Gr(e){return typeof e!="string"?"":e.trim().slice(0,200)}function Wr(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function Yr(e){let t=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;return Number.isFinite(t)?Math.round(Math.min(100,Math.max(0,t))):75}function we(e){let t=e??{},o=$r(t.micDeviceId);return{micDeviceId:o,micLabel:o===G?"":Gr(t.micLabel),soundCuesEnabled:Wr(t.soundCuesEnabled),soundCuesVolume:Yr(t.soundCuesVolume)}}function De(e,t){let o=t.trim();return o?e?/\s$/.test(e)?`${e}${o}`:`${e} ${o}`:o:e}var Qn="zcc:draft-studio:audio-prefs:v1";function dn(){try{if(typeof localStorage>"u")return null;let e=localStorage.getItem(Qn);if(!e)return null;let t=JSON.parse(e);return!t||typeof t!="object"||Array.isArray(t)?null:we(t)}catch{return null}}function ke(){return dn()??we({})}function Ee(e){let t=we(e);try{typeof localStorage<"u"&&localStorage.setItem(Qn,JSON.stringify({micDeviceId:t.micDeviceId,micLabel:t.micDeviceId===G?"":t.micLabel,soundCuesEnabled:String(t.soundCuesEnabled),soundCuesVolume:String(t.soundCuesVolume)}))}catch{}return t}var Kr="No speech detected.",ln={phase:"idle",notice:null,error:null};function eo(e,t){switch(t.type){case"START":return e.phase==="idle"||e.phase==="error"?{phase:"starting",notice:null,error:null}:e;case"STARTED":return e.phase==="starting"?{...e,phase:"recording"}:e;case"STOP":return e.phase==="recording"||e.phase==="starting"?{phase:"processing",notice:null,error:null}:e;case"CANCEL":return e.phase==="recording"||e.phase==="starting"?{...ln}:e;case"SUCCESS":case"NO_SPEECH":return e.phase!=="processing"?e:{phase:"idle",notice:t.type==="NO_SPEECH"?Kr:t.notice,error:null};case"CLEAR_NOTICE":return e.notice?{...e,notice:null}:e;case"FAILURE":return{phase:"error",notice:null,error:t.message}}}var qr={start:[{frequency:523.25,offsetSec:0,durationSec:.11,type:"sine",peakFactor:.9},{frequency:659.25,offsetSec:.075,durationSec:.14,type:"sine",peakFactor:1}],stop:[{frequency:493.88,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85}],complete:[{frequency:659.25,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85},{frequency:783.99,offsetSec:.075,durationSec:.16,type:"sine",peakFactor:1}],error:[{frequency:329.63,offsetSec:0,durationSec:.12,type:"triangle",peakFactor:.9},{frequency:246.94,offsetSec:.095,durationSec:.16,type:"triangle",peakFactor:.9}]},Tt=null;function Zr(){if(typeof window>"u")return null;let e=window.AudioContext??window.webkitAudioContext;return e?((!Tt||Tt.state==="closed")&&(Tt=new e),Tt):null}function to(e,t,o){let n=e.currentTime,r=qr[t],s=null,d=0;for(let a of r){let l=e.createOscillator(),c=e.createGain(),u=n+a.offsetSec,m=u+a.durationSec,f=a.offsetSec+a.durationSec+.02,g=o*(a.peakFactor??1);f>=d&&(d=f,s=l),l.type=a.type??"sine",l.frequency.setValueAtTime(a.frequency,u),c.gain.setValueAtTime(1e-4,u),c.gain.exponentialRampToValueAtTime(Math.max(2e-4,g),u+.015),c.gain.exponentialRampToValueAtTime(1e-4,m),l.connect(c),c.connect(e.destination),l.start(u),l.stop(m+.02)}return{finalOsc:s,totalDurationSec:d}}function no(e,t){let o=Math.ceil(t*1e3)+40;return new Promise(n=>{let r=!1,s=null,d=()=>{r||(r=!0,s!==null&&clearTimeout(s),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("ended",d),n())};if(e&&typeof e.addEventListener=="function")e.addEventListener("ended",d,{once:!0});else if(e&&"onended"in e){let a=e.onended;e.onended=function(l){typeof a=="function"&&a.call(this,l),d()}}s=setTimeout(d,o)})}async function Xr(e){if(e.state!=="suspended")return e.state==="running";let t=null;try{return await Promise.race([e.resume(),new Promise(o=>{t=setTimeout(o,750)})]),e.state!=="suspended"}catch{return!1}finally{t!==null&&clearTimeout(t)}}function W(e,t){if(!t.enabled)return null;let o=Math.min(100,Math.max(0,t.volume));if(!Number.isFinite(o)||o<=0)return null;try{let n=Zr();if(!n)return null;let r=o/100*.2;if(n.state==="suspended")return(async()=>{if(!await Xr(n))return;let{finalOsc:l,totalDurationSec:c}=to(n,e,r);await no(l,c)})().catch(()=>{});let{finalOsc:s,totalDurationSec:d}=to(n,e,r);return no(s,d)}catch{return null}}var It=16e3,oo=44,nt=2,Jr=256,Qr="This recording couldn't be prepared for Local Whisper. Try again.",ei=async(e,t)=>{let n=await new OfflineAudioContext(1,1,t).decodeAudioData(e),r=Array.from({length:n.numberOfChannels},(s,d)=>n.getChannelData(d));return{sampleRate:n.sampleRate,channels:r}};function ti(e){if(e.length===0)return new Float32Array(0);if(e.length===1)return e[0];let t=Math.min(...e.map(n=>n.length)),o=new Float32Array(t);for(let n=0;n<t;n+=1){let r=0;for(let s of e)r+=s[n];o[n]=r/e.length}return o}function ni(e,t,o){let n=2*t+2,r=o===0?1:o+1,s=new Float32Array(r*n),d=2*Math.PI*.45/e,a=Math.PI/(t+1);for(let l=0;l<r;l+=1){let c=o===0?0:l/o,u=l*n,m=0;for(let f=0;f<n;f+=1){let g=f-t-c,v=d*g,h=v===0?1:Math.sin(v)/v,y=.5*(1+Math.cos(a*g)),E=h*y;s[u+f]=E,m+=E}if(m!==0)for(let f=0;f<n;f+=1)s[u+f]/=m}return s}function oi(e,t,o){let n=new Float32Array(o),r=e.length-1,s=Math.max(4,Math.ceil(3*t)),d=2*s+2,a=Number.isInteger(t)?0:Jr,l=ni(t,s,a);for(let c=0;c<o;c+=1){let u=c*t,m=Math.floor(u),g=(a===0?0:Math.round((u-m)*a))*d,v=m-s;if(v>=0&&v+d-1<=r){let h=0;for(let y=0;y<d;y+=1)h+=e[v+y]*l[g+y];n[c]=h}else{let h=Math.max(0,-v),y=Math.min(d-1,r-v),E=0,w=0;for(let C=h;C<=y;C+=1){let R=l[g+C];E+=e[v+C]*R,w+=R}n[c]=w!==0?E/w:0}}return n}function ri(e,t,o){if(!Number.isFinite(t)||!Number.isFinite(o)||t<=0||o<=0)throw new Error("invalid sample rate");if(t===o||e.length===0)return e;let n=t/o,r=Math.max(1,Math.round(e.length/n));if(n>1)return oi(e,n,r);let s=new Float32Array(r),d=e.length-1;for(let a=0;a<r;a+=1){let l=a*n,c=Math.min(Math.floor(l),d),u=Math.min(c+1,d),m=l-c;s[a]=e[c]+(e[u]-e[c])*m}return s}async function ii(e,t,o){if(!Number.isFinite(t)||!Number.isFinite(o)||t<=0||o<=0)throw new Error("invalid sample rate");if(t===o||e.length===0)return e;if(typeof OfflineAudioContext=="function")try{let n=Math.max(1,Math.round(e.length*o/t)),r=new OfflineAudioContext(1,n,o),s=r.createBuffer(1,e.length,t);s.getChannelData(0).set(e);let d=r.createBufferSource();d.buffer=s,d.connect(r.destination),d.start(0);let a=await r.startRendering();if(a.sampleRate===o&&a.length>0)return a.getChannelData(0)}catch{}return ri(e,t,o)}function si(e,t){let o=e.length*nt,n=new Uint8Array(oo+o),r=new DataView(n.buffer),s=(d,a)=>{for(let l=0;l<a.length;l+=1)r.setUint8(d+l,a.charCodeAt(l))};s(0,"RIFF"),r.setUint32(4,36+o,!0),s(8,"WAVE"),s(12,"fmt "),r.setUint32(16,16,!0),r.setUint16(20,1,!0),r.setUint16(22,1,!0),r.setUint32(24,t,!0),r.setUint32(28,t*nt,!0),r.setUint16(32,nt,!0),r.setUint16(34,8*nt,!0),s(36,"data"),r.setUint32(40,o,!0);for(let d=0;d<e.length;d+=1){let a=Math.max(-1,Math.min(1,e[d]));r.setInt16(oo+d*nt,a<0?a*32768:a*32767,!0)}return n}function ai(e){let t=atob(e),o=new Uint8Array(t.length);for(let n=0;n<t.length;n+=1)o[n]=t.charCodeAt(n);return o.buffer}async function di(e,t=ei){let o;try{let n=await t(ai(e.base64),It);if(!Number.isFinite(n.sampleRate)||n.sampleRate<=0)throw new Error("decoder returned an invalid sample rate");let r=ti(n.channels),s=n.sampleRate===It?r:await ii(r,n.sampleRate,It);o=si(s,It)}catch{throw new ne("RECORDING_FAILED",Qr)}return{base64:await sn(new Blob([o],{type:"audio/wav"})),mimeType:"audio/wav"}}async function Rt(e,t,o=di){return(await e.call(Pe).catch(()=>null))?.audioFormat==="wav"?o(t):t}var li="Draft Studio returned an unexpected response. Try again.",ci="Dictation failed. Try again.",ui=4e3,pn={cleanupEnabled:!0,llmProvider:"assistant",llmModel:"assistant",tone:"standard",sttProvider:"system"};function cn(e,t=pn){if(!e||typeof e!="object")return t;let o="cleanupEnabled"in e?ue({cleanupEnabled:e.cleanupEnabled,llmProvider:"llmProvider"in e?e.llmProvider:t.llmProvider}):e.llmProvider==="none"?!1:t.cleanupEnabled,n=t.llmProvider;if(typeof e.llmProvider=="string"&&e.llmProvider.trim()){let a=e.llmProvider.trim();a!=="none"&&(n=He(a))}let r=t.llmModel;typeof e.llmModel=="string"&&e.llmModel.trim()?r=e.llmModel.trim():typeof e.llmProvider=="string"&&e.llmProvider.trim()&&e.llmProvider.trim()!=="none"&&e.llmProvider.trim()!==t.llmProvider&&(r=n==="assistant"?"assistant":"");let s=typeof e.tone=="string"&&Fe.includes(e.tone)?e.tone:t.tone,d=typeof e.sttProvider=="string"&&e.sttProvider.trim()?e.sttProvider.trim():t.sttProvider;return{cleanupEnabled:o,llmProvider:n,llmModel:r,tone:s,sttProvider:d}}function pi(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function un(e){return typeof e=="object"&&e!==null&&!("ok"in e&&"status"in e)}function ot(e,t){if(e==null)return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0};if(e==="global"||typeof e=="object"&&e.kind==="global"){let o=typeof e=="object"?e:null;return{projectId:o?.projectId||void 0,threadId:o?.threadId||void 0}}if(typeof e=="object"){let o="projectId"in e&&e.projectId!==void 0,n="threadId"in e&&e.threadId!==void 0;return{projectId:(o?e.projectId:t?.projectId)||void 0,threadId:(n?e.threadId:t?.threadId)||void 0}}return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0}}async function mi(e,t,o){let n=await Rt(e,t),r=await e.call(lt,{audio:n.base64,mimeType:n.mimeType,source:"composer",...o.projectId?{projectId:o.projectId}:{},...o.threadId?{threadId:o.threadId}:{},...typeof o.audioDurationMs=="number"?{audioDurationMs:o.audioDurationMs}:{}});if(!pi(r))throw new Error(li);return r}function ro(e){return e instanceof Error&&e.message?e.message:ci}function Ye(e){return{enabled:e.soundCuesEnabled,volume:e.soundCuesVolume}}function fi(e,t){if(e.refineNotice)return`Inserted the raw transcript. ${e.refineNotice.message}`;if(e.llmProvider==="none"||e.llmProvider===void 0&&t?.cleanupEnabled===!1)return"Added raw transcript.";let n=e.llmProvider??t?.llmProvider??"assistant",r=e.llmModel??t?.llmModel??(n==="assistant"?"assistant":""),s=t?.resolveModelLabel?.(n,r);return`Improved with ${Ce(n,r,s)}.`}function gi(e,t,o,n=ke(),r){if(!e.ok){W("error",Ye(n)),o({type:"FAILURE",message:e.message});return}if(e.status==="no-speech"){o({type:"NO_SPEECH"});return}W("complete",Ye(n)),t.updateText(d=>De(d,e.text)),t.focus();let s=fi(e,r);o({type:"SUCCESS",notice:s})}function bi(e,t,o,n){return t()?(e.onError=r=>{t()&&n(r)},e.onAutoStop=()=>{t()&&o()},e):(e.cancel(),null)}function vi(e,t,o,n,r,s){let d=a=>{W("error",Ye(s())),r({type:"FAILURE",message:ro(a)})};return e.then(a=>{if(!a)return null;let l=bi(a,o,n,c=>{t.current=null,d(c)});return l&&(t.current=l),l},a=>(o()&&d(a),null))}function hi(e,t,o){let n=x(null),r=x(null),s=x(0),d=x(!0),a=S(()=>{s.current++,r.current=null,n.current&&(n.current.cancel(),n.current=null),t({type:"CANCEL"})},[t]);A(()=>(d.current=!0,()=>{d.current=!1,a()}),[a]);let l=S(async()=>{let f=r.current?await r.current:n.current;return n.current=null,f},[]),c=S(async(f,g)=>{let v=++s.current,h=()=>d.current&&s.current===v,y=W("start",Ye(g)),w=vi((async()=>y&&(await y,!h())?null:await(g.micDeviceId!==G?e({deviceId:g.micDeviceId}):e()))(),n,h,f,t,o);r.current=w,await w&&h()&&t({type:"STARTED"}),r.current===w&&(r.current=null)},[t,o,e]),u=S(()=>d.current,[]),m=S(()=>n.current?.getAudioLevel?.()??null,[]);return{start:c,takeSession:l,cancel:a,isMounted:u,getAudioLevel:m}}function io({startSession:e=Me,noticeDurationMs:t=ui,resolveModelLabel:o}={}){let n=Je(),r=ge(),s=$e(),d=Xe(),a=x(d);a.current=d;let l=x(o);l.current=o;let[c,u]=kn(eo,ln),m=x(c.phase);m.current=c.phase;let f=x(null),g=x(ke()),v=x(null),h=S(()=>g.current,[]),{start:y,takeSession:E,cancel:w,isMounted:C,getAudioLevel:R}=hi(e,u,h),[P,M]=b(null),[T,B]=b(0),[q,k]=b(!1),[U,V]=b(pn),[oe,Z]=b(null),Y=x(pn),D=x(0),H=x(0),le=x({});le.current=ot(r?.scope,s);let K=S(O=>{let z=Ee(O);f.current=z,(m.current==="idle"||m.current==="error")&&(g.current=z);let J=cn(O,Y.current);Y.current=J,V(J)},[]);A(()=>{let O=!0;return a.current.call(he).then(z=>{!O||!un(z)||K(z)}).catch(z=>{console.warn(`[DraftStudio] ${he} failed:`,z)}),()=>{O=!1}},[K]),Q(je,O=>{!un(O)||H.current>0||K(O)});let X=S(O=>{let z=++D.current;H.current++;let J=Y.current,_e=cn(O,J);return Y.current=_e,V(_e),Z(null),a.current.call(ie,O).then(ae=>{if(D.current===z&&un(ae)){let _=cn(ae,Y.current);Y.current=_,V(_)}}).catch(ae=>{console.warn(`[DraftStudio] ${ie} failed:`,ae),D.current===z&&(Y.current=J,V(J),Z("Could not update dictation setting."))}).finally(()=>{H.current=Math.max(0,H.current-1)})},[]),Ne=S(()=>{Z(null)},[]);A(()=>{if(c.phase!=="recording"){M(null),B(0);return}let O=Date.now();v.current=O;let z=()=>{M(R()),B(Math.floor((Date.now()-O)/1e3))};z();let J=setInterval(z,100);return()=>clearInterval(J)},[R,c.phase]),A(()=>{if(!c.notice)return;let O=setTimeout(()=>{u({type:"CLEAR_NOTICE"})},t);return()=>clearTimeout(O)},[t,c.notice]);let ee=S(()=>{u({type:"CLEAR_NOTICE"})},[]),ve=S(async()=>{let O=g.current,z=Y.current,J=v.current;v.current=null;let _e=J!==null?Math.max(0,Date.now()-J):void 0;u({type:"STOP"});let ae=await E();if(!(!C()||!ae))try{let _=await ae.stop();if(!C())return;W("stop",Ye(O));let j=await mi(d,_,{...le.current,audioDurationMs:_e});if(!C())return;gi(j,n,u,O,{cleanupEnabled:z.cleanupEnabled,llmProvider:z.llmProvider,llmModel:z.llmModel,resolveModelLabel:(qe,Ie)=>l.current?.(qe,Ie)})}catch(_){if(!C())return;W("error",Ye(O)),u({type:"FAILURE",message:ro(_)})}},[n,C,d,E]),Le=S(async()=>{let O=dn()??f.current??we({});g.current=O,k(!1),u({type:"START"}),await y(()=>{k(!0),ve()},O)},[ve,y]),Ht=S(()=>{c.phase==="recording"||c.phase==="starting"?ve():c.phase!=="processing"&&Le()},[Le,ve,c.phase]);return{phase:c.phase,error:c.error,notice:c.notice,level:P,seconds:T,autoStopped:q,preferences:U,preferenceError:oe,updatePreferences:X,clearPreferenceError:Ne,onClick:Ht,cancel:w,clearNotice:ee,beginDictation:Le,finishDictation:ve}}var yi="Could not load available models. Try refreshing.";function Pt({rpc:e,composerProviderId:t,composerFamilyId:o,lazy:n=!1,onRealtimeUpdate:r}){let[s,d]=b(null),[a,l]=b(!1),[c,u]=b(null),m=x(e);m.current=e;let f=x(r);f.current=r;let g=x(!1),v=x(0),h=x(!0),y=S((C=!1)=>{if(!m.current)return;let R=++v.current;l(!0),u(null),m.current.call(et,C?{refresh:!0}:void 0).then(P=>{!h.current||v.current!==R||(Array.isArray(P)&&(g.current=!0,d(P)),l(!1))}).catch(P=>{!h.current||v.current!==R||(console.warn(`[DraftStudio] ${et} failed:`,P),u(yi),l(!1))})},[]),E=S(()=>{g.current||y(!1)},[y]);return Q(pt,C=>{h.current&&(Array.isArray(C)&&(v.current++,g.current=!0,d(C),l(!1),u(null)),f.current?.())}),A(()=>(h.current=!0,n||y(!1),()=>{h.current=!1,v.current++}),[n,y]),{providerOptions:N(()=>St(s,{providerId:t,familyId:o}),[o,t,s]),isLoadingModels:a,modelsError:c,loadModels:y,ensureLoaded:E}}function xi(e,t){let o=e.find(n=>n.isComposerMatch&&n.models.length>0)??e.find(n=>n.isComposerMatch);if(o){let n=o.models[0];return{providerId:o.id,modelId:n?n.key||n.id:void 0}}if(t&&t.providerId!=="assistant"){let n=e.find(r=>r.id===t.providerId&&r.models.length>0);if(n){let s=(t.modelId?n.models.find(d=>d.id===t.modelId||d.key===t.modelId):void 0)??n.models[0];return{providerId:n.id,modelId:s?s.key||s.id:void 0}}}return null}function rt(e,t,o){let n=e.indexOf(xt),r=n>=0?e.slice(0,n):null,s=n>=0?e.slice(n+xt.length):e,d=r?t.filter(a=>a.id===r):t;for(let a of d){let l=a.models.find(c=>c.key===s||c.id===s);if(l)return{providerId:a.id,selectedModelKey:l.key||l.id,actualModelId:l.id}}return{providerId:o,selectedModelKey:"",actualModelId:s}}function Si(e){return e.some(t=>t.providerId!=="assistant"&&Array.isArray(t.models)&&t.models.length>0)}function so(e,t,o,n){!t.current||o>=en.length||(e.current=setTimeout(()=>{t.current&&n()},en[o]))}function wi(e,t,o){let[n,r]=b(null),[s,d]=b(!0),[a,l]=b(null),c=x(0),u=x(null),m=S(()=>{u.current&&clearTimeout(u.current),u.current=null},[]),f=S((g={})=>{let v=g.refresh===!0,h=g.retryAttempt??0;m();let y=++c.current;d(!0),(v||h===0)&&l(null);let E=()=>f({retryAttempt:h+1});e.current.call(et,v?{refresh:!0}:void 0).then(w=>{if(!t.current||c.current!==y)return;let C=Array.isArray(w)?w:[];r(C),d(!1),!Si(C)&&!v&&so(u,t,h,E)}).catch(()=>{!t.current||c.current!==y||(d(!1),l("Could not load Composer models. Using Zana Assistant."),so(u,t,h,E))})},[m,t,e]);return Q(pt,g=>{!t.current||!Array.isArray(g)||(c.current++,r(g),d(!1),l(null),m(),o())}),A(()=>()=>{c.current++,m()},[m]),{discoveredProviders:n,isLoadingModels:s,modelsLoadError:a,loadAvailableModels:f}}function Ei({rpcRef:e,providerOptions:t,activeProvider:o,activeModel:n,selectedProviderId:r,setSelectedProviderId:s,setSelectedModelId:d,userManuallySelectedModel:a,onManualModelSelect:l,pendingPreferenceSavesRef:c,onErrorNotice:u}){let[m,f]=b(!0),g=x(!0),v=x(0),h=S(w=>{g.current=w,f(w)},[]),y=S(w=>{let C=++v.current,R=g.current;h(w);let P=w?{cleanupEnabled:"true",llmProvider:o?.id??"assistant",llmModel:n?.id??"assistant"}:{cleanupEnabled:"false"};c&&c.current++,e.current.call(ie,P).catch(()=>{v.current===C&&h(R),u("Could not update cleanup setting.")}).finally(()=>{c&&(c.current=Math.max(0,c.current-1))})},[n?.id,o?.id,u,c,e,h]),E=S(w=>{let C=rt(w,t,r);C.selectedModelKey&&(a.current=!0,l?.(),s(C.providerId),d(C.selectedModelKey),c&&c.current++,e.current.call(ie,{cleanupEnabled:String(g.current),llmProvider:C.providerId,llmModel:C.actualModelId}).catch(()=>{u("Could not update refinement model setting.")}).finally(()=>{c&&(c.current=Math.max(0,c.current-1))}))},[u,l,c,t,e,r,d,s,a]);return{autoCleanupEnabled:m,setAutoCleanupEnabled:h,handleToggleAutoCleanup:y,handleGroupedModelChange:E}}function ao(e){let{rpc:t,mountedRef:o,composerProviderId:n,composerFamilyId:r,selectedProviderId:s,setSelectedProviderId:d,selectedModelId:a,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:u,savedLlmSettings:m,pendingPreferenceSavesRef:f,onModelsRealtimeRefresh:g,onErrorNotice:v}=e,h=x(t);h.current=t;let y=wi(h,o,g),E=N(()=>St(y.discoveredProviders,{providerId:n,familyId:r}),[y.discoveredProviders,n,r]),w=N(()=>E.find(M=>M.id===s)??E[0],[E,s]),C=w?.models??[],R=N(()=>C.find(M=>M.id===a||M.key===a)??C[0],[C,a]);A(()=>{if(y.discoveredProviders===null||c.current||E.length===0)return;let M=xi(E,m);M&&(d(M.providerId),M.modelId&&l(M.modelId))},[y.discoveredProviders,E,m,l,d,c]);let P=Ei({rpcRef:h,providerOptions:E,activeProvider:w,activeModel:R,selectedProviderId:s,setSelectedProviderId:d,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:u,pendingPreferenceSavesRef:f,onErrorNotice:v});return{isLoadingModels:y.isLoadingModels,modelsLoadError:y.modelsLoadError,loadAvailableModels:y.loadAvailableModels,providerOptions:E,activeProvider:w,activeModel:R,...P}}var Ti="Dictation",Ii={idle:"Start dictation",starting:"Stop dictation",recording:"Stop dictation",processing:"Transcribing",error:"Start dictation"},Ri={system:"Zana Voice","local-whisper":"Local Whisper",openai:"OpenAI","google-gemini":"Google Gemini"},lo={position:"absolute",width:1,height:1,padding:0,margin:-1,overflow:"hidden",clip:"rect(0, 0, 0, 0)",whiteSpace:"nowrap",border:0};function Ci(e,t,o){A(()=>{if(!e)return;let n=s=>{s.key==="Escape"&&(s.preventDefault(),o())},r=s=>{let d=s.target;t.current&&d&&!t.current.contains(d)&&o()};return document.addEventListener("keydown",n),document.addEventListener("pointerdown",r),document.addEventListener("mousedown",r),()=>{document.removeEventListener("keydown",n),document.removeEventListener("pointerdown",r),document.removeEventListener("mousedown",r)}},[t,o,e])}function Pi({preferences:e,providerOptions:t,selectedModel:o,isLoadingModels:n,popoverError:r,sttLabel:s,onToggleCleanup:d,onSelectModel:a,onRefreshModels:l,onSelectTone:c,onOpenSettings:u}){let m=e.cleanupEnabled,f=o.isCustomOption?{value:o.encodedValue,label:`${o.providerDisplayName} \xB7 ${o.modelLabel}`}:null;return p("div",{className:"ds-mic-popover",role:"dialog","aria-label":"Dictation text improvement",onClick:g=>g.stopPropagation(),children:[p("div",{className:"ds-mic-popover-toggle-row",children:[i("span",{id:"ds-mic-popover-improve-label",className:"ds-mic-popover-toggle-label",children:"Improve dictated text"}),i("button",{type:"button",className:"ds-switch ds-mic-popover-switch",role:"switch","aria-checked":m,"aria-labelledby":"ds-mic-popover-improve-label",onClick:d})]}),p("div",{className:`ds-mic-popover-field ${m?"":"disabled"}`,children:[i("label",{htmlFor:"ds-mic-popover-model",className:"ds-mic-popover-label",children:"Model"}),i(ze,{id:"ds-mic-popover-model",ariaLabel:"Cleanup model",value:o.encodedValue,providerOptions:t,customOption:f,disabled:!m,isLoading:n,refreshDisabled:!m||n,rowClassName:"ds-mic-popover-model-row",selectClassName:"ds-mic-popover-select",refreshClassName:"ds-mic-popover-refresh",onChange:a,onRefresh:l})]}),p("div",{className:`ds-mic-popover-field ${m?"":"disabled"}`,children:[i("label",{htmlFor:"ds-mic-popover-tone",className:"ds-mic-popover-label",children:"Cleanup tone"}),i("select",{id:"ds-mic-popover-tone",className:"ds-mic-popover-select","aria-label":"Cleanup tone",value:e.tone,disabled:!m,onChange:g=>c(g.target.value),children:Fe.map(g=>i("option",{value:g,children:vt[g]??g},g))})]}),r?i("div",{role:"alert",className:"ds-mic-popover-error",children:r}):null,p("div",{className:"ds-mic-popover-footer",children:[p("span",{className:"ds-mic-popover-speech",title:`Speech-to-text: ${s}`,children:["Speech: ",s]}),i("button",{type:"button",className:"ds-mic-popover-settings-btn",onClick:u,children:"Open Settings"})]})]})}function Ai({phase:e,isActive:t,isNotice:o,onClick:n}){return i("button",{type:"button",className:`ds-mic-button ds-mic-${e} ${t?"ds-pill-btn-stop":"ds-idle-icon"}`,"aria-label":Ti,"aria-pressed":e==="recording"||e==="starting",title:Ii[e],disabled:e==="processing",onClick:n,style:o?{display:"none"}:void 0,children:e==="idle"||e==="error"?i("svg",{viewBox:"0 0 24 24",width:"16",height:"16","aria-hidden":"true",focusable:"false",children:i("path",{d:"M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0h-2a5 5 0 0 1-10 0H5Zm6 9h2v-3h-2v3Z",fill:"currentColor"})}):e==="processing"?i("span",{className:"ds-mic-spinner","aria-hidden":"true"}):i("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:i("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2.5",fill:"currentColor"})})})}function Mi({cleanupEnabled:e,shortModelLabel:t,popoverOpen:o,tooltip:n,onToggle:r}){return p(F,{children:[i("span",{className:"ds-mic-split-divider","aria-hidden":"true"}),p("button",{type:"button",className:`ds-mic-mode-btn ${e?"ds-mic-mode-on":"ds-mic-mode-raw"}`,"aria-label":"Text improvement settings","aria-expanded":o,"aria-haspopup":"dialog",title:n,onClick:r,children:[e?i("span",{className:"ds-mic-mode-sparkle","aria-hidden":"true",children:"\u2728"}):null,i("span",{className:"ds-mic-mode-label",children:e?t:"Raw"}),i("span",{className:"ds-mic-mode-caret","aria-hidden":"true",children:"\u25BE"})]})]})}function Di({phase:e,formattedTime:t,level:o,seconds:n,autoStopped:r,processingStatusText:s,onCancel:d}){return p(F,{children:[e==="starting"?p(F,{children:[p("div",{className:"ds-pill-timer-badge",children:[i("div",{className:"ds-pill-dot ds-pill-dot-starting"}),i("span",{className:"ds-pill-timer-text",children:"0:00"})]}),p("div",{className:"ds-pill-center",role:"status",children:[i("span",{className:"ds-mic-spinner","aria-hidden":"true"}),i("span",{className:"ds-pill-status",children:"Requesting microphone\u2026"})]})]}):null,e==="recording"?p(F,{children:[p("div",{className:"ds-pill-timer-badge",children:[i("div",{className:"ds-pill-dot"}),p("span",{className:"ds-pill-timer-text",children:[i("span",{className:"ds-sr-only",style:lo,children:"Recording "}),t]})]}),p("div",{className:"ds-pill-center",role:"status",children:[o===null?i("span",{className:"ds-sr-only",style:lo,children:"Audio meter unavailable"}):null,i("span",{className:`ds-pill-waveform ${o===null?"animated":""}`,"aria-label":"Microphone audio activity",role:"meter","aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":Math.round((o??.3)*100),children:[.4,.7,1,.7,.4].map((a,l)=>i("span",{className:"ds-pill-waveform-bar",style:o!==null?{height:`${Math.max(3,o*a*20)}px`}:void 0},l))}),i("span",{className:"ds-pill-status",children:"Listening..."}),o!==null&&o<.015&&n>=5?i("span",{className:"ds-mic-quiet-warning",children:"No audio detected \u2014 check your microphone."}):null]})]}):null,e==="processing"?p(F,{children:[i("div",{className:"ds-pill-timer-badge",children:i("span",{className:"ds-pill-timer-text",children:t})}),i("div",{className:"ds-pill-center",role:"status",children:p("span",{className:"ds-pill-status",children:[i("span",{className:"ds-mic-spinner","aria-hidden":"true"})," ",r?"Recording limit reached. ":"",s]})})]}):null,e==="starting"||e==="recording"?i("button",{type:"button",className:"ds-mic-cancel ds-pill-btn-cancel",onClick:d,"aria-label":"Cancel recording",title:"Cancel recording",children:i("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:i("path",{d:"M18 6L6 18M6 6l12 12",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round"})})}):null]})}function co({startSession:e=Me}){let t=We(),o=ge(),n=$e(),r=!!ot(o?.scope,n).projectId;return Un(t,r)?i(ki,{startSession:e}):null}function ki({startSession:e=Me}){se();let t=an(),o=ge(),n=Ge(),r=x(null),[s,d]=b(!1),{providerOptions:a,isLoadingModels:l,modelsError:c,loadModels:u,ensureLoaded:m}=Pt({rpc:t,composerProviderId:o?.providerId,composerFamilyId:o?.familyId,lazy:!0}),f=S((K,X)=>!K||!X?void 0:a.find(ee=>ee.id===K)?.models.find(ee=>ee.id===X||ee.key===X)?.label,[a]),g=io({startSession:e,resolveModelLabel:f}),{phase:v,error:h,notice:y,level:E,seconds:w,autoStopped:C,preferences:R,preferenceError:P}=g,M=S(()=>{d(!1),g.clearPreferenceError()},[g.clearPreferenceError]);A(()=>{(v!=="idle"||y)&&M()},[M,y,v]),Ci(s,r,M);let T=N(()=>wt(a,R.llmProvider,R.llmModel),[R.llmModel,R.llmProvider,a]),B=Ce(T.providerId,T.modelId,T.isCustomOption?void 0:T.modelLabel),q=Ri[R.sttProvider]??R.sttProvider,k=v==="starting"||v==="recording"||v==="processing",U=v==="idle"&&!!y,V=v==="idle"&&!U,oe=`${Math.floor(w/60)}:${String(w%60).padStart(2,"0")}`,Z=R.cleanupEnabled?`Text improvement: ${T.providerDisplayName} \xB7 ${T.modelLabel}`:`Dictation only (no AI text improvement) \xB7 Speech: ${q}`,Y=()=>{if(s){M();return}d(!0),m()},D=()=>{let K=R.cleanupEnabled?{cleanupEnabled:"false"}:{cleanupEnabled:"true",llmProvider:T.providerId,llmModel:T.modelId};g.updatePreferences(K)},H=K=>{let X=rt(K,a,T.providerId);X.selectedModelKey&&g.updatePreferences({llmProvider:X.providerId,llmModel:X.actualModelId})},le=()=>{M(),An(),n?.toPluginPanel?.(de)};return p("div",{ref:r,className:`ds-mic ds-dictation-pill ds-phase-${v} ${U?"ds-has-notice":""} ${s?"ds-popover-open":""}`,onClick:U?g.clearNotice:void 0,title:U?"Click to dismiss":void 0,children:[i(Ai,{phase:v,isActive:k,isNotice:U,onClick:()=>{s&&M(),g.onClick()}}),V?i(Mi,{cleanupEnabled:R.cleanupEnabled,shortModelLabel:B,popoverOpen:s,tooltip:Z,onToggle:Y}):null,V&&s?i(Pi,{preferences:R,providerOptions:a,selectedModel:T,isLoadingModels:l,popoverError:P??c,sttLabel:q,onToggleCleanup:D,onSelectModel:H,onRefreshModels:()=>u(!0),onSelectTone:K=>void g.updatePreferences({tone:K}),onOpenSettings:le}):null,U?p("span",{role:"status",className:"ds-notice-content",children:[i("span",{className:"ds-notice-check",children:"\u2713"}),i("span",{className:"ds-pill-status",children:y})]}):null,i(Di,{phase:v,formattedTime:oe,level:E,seconds:w,autoStopped:C,processingStatusText:R.cleanupEnabled?"Transcribing & improving\u2026":"Transcribing\u2026",onCancel:g.cancel}),v==="error"&&h?i("span",{role:"alert",className:"ds-pill-status ds-mic-error",children:h}):null]})}async function Te(e){if(!e)return!1;if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.writeText=="function")try{return await navigator.clipboard.writeText(e),!0}catch{}if(typeof document<"u"){let t=document.createElement("textarea");t.value=e,t.setAttribute("readonly",""),t.style.position="fixed",t.style.top="-9999px",t.style.left="-9999px",t.style.opacity="0";try{if(document.body.appendChild(t),t.focus(),t.select(),document.execCommand("copy"))return!0}catch{}finally{t.parentNode&&t.parentNode.removeChild(t)}}return!1}function uo(){if(typeof navigator>"u")return"Ctrl+V";let e=navigator,t=e.userAgentData?.platform||e.platform||e.userAgent||"";return/mac|iphone|ipad|ipod/i.test(t)?"\u2318V":"Ctrl+V"}function Ni(e){try{e.focus({preventScroll:!0})}catch{e.focus()}}function Li(){if(typeof document>"u"||typeof document.execCommand!="function"||!document.body)return{status:"unavailable"};let e=document.createElement("textarea");e.setAttribute("aria-hidden","true"),e.tabIndex=-1,e.style.position="fixed",e.style.top="-9999px",e.style.left="-9999px",e.style.opacity="0";let t=!1,o="",n=s=>{t=!0,o=s.clipboardData?.getData("text/plain")||s.clipboardData?.getData("text")||""},r=document.activeElement;try{e.addEventListener("paste",n,{once:!0}),document.body.appendChild(e),Ni(e);let s=document.execCommand("paste"),d=e.value||o;return d&&d.trim()?{status:"ok",text:d}:s&&t?{status:"empty"}:{status:"unavailable"}}catch{return{status:"unavailable"}}finally{if(e.removeEventListener("paste",n),e.parentNode&&e.parentNode.removeChild(e),r instanceof HTMLElement&&r!==e&&r.isConnected)try{r.focus({preventScroll:!0})}catch{}}}async function po(){if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.readText=="function")try{let e=await navigator.clipboard.readText();return e&&e.trim()?{status:"ok",text:e}:{status:"empty"}}catch{}return Li()}var _i={[I.improve]:"Improve writing",[I.executive]:"Summarize",[I.spec]:"Technical spec",[I.prompt]:"AI prompt",[I.custom]:"Custom",[I.translate]:"Translate"},Oi={standard:"Standard",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom"},At={composer:"Composer",home:"Home",studio:"Draft Studio"},mn={system:"Zana Voice","local-whisper":"Local Whisper","google-gemini":"Google Gemini",google:"Google Gemini",openai:"OpenAI",anthropic:"Anthropic",assistant:"Zana Assistant"};function mo(e){if(e.presetId===I.translate||e.targetLanguage){let n=e.targetLanguage?xe(e.targetLanguage)?.label??e.targetLanguage:null;return n?`Translate \xB7 ${n}`:"Translate"}if(e.presetId===I.prompt||e.promptStyle){let n=e.promptStyle?ye[e.promptStyle]??e.promptStyle:null;return n?`AI prompt \xB7 ${n}`:"AI prompt"}let t=e.presetId?_i[e.presetId]:null,o=e.tone?Oi[e.tone]??e.tone:null;return t==="Improve writing"&&o?`Improve \xB7 ${o}`:t||(o?`Refinement \xB7 ${o}`:"Refinement")}function Mt(e){return e.kind==="dictation"?"Dictation":e.kind==="dictation_cleanup"?e.presetId||e.targetLanguage||e.promptStyle?`Dictation + ${mo(e)}`:"Dictation + Cleanup":mo(e)}function Dt(e){if(e===null||!Number.isFinite(e)||e<0)return null;if(e<1e3)return`${Math.round(e)}ms`;let t=Math.round(e/1e3);if(t<60)return`${t}s`;let o=Math.floor(t/60),n=t%60;return`${o}m ${String(n).padStart(2,"0")}s`}function fo(e,t=Date.now()){let o=Math.max(0,Math.floor((t-e)/1e3));if(o<60)return"Just now";let n=Math.floor(o/60);if(n<60)return`${n}m ago`;let r=Math.floor(n/60);if(r<24)return`${r}h ago`;try{return new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric"})}catch{return`${Math.floor(r/24)}d ago`}}function go(e){try{return new Date(e).toLocaleString(void 0,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}catch{return String(e)}}function bo(e,t=Date.now()){let o=new Date(t);o.setHours(0,0,0,0);let n=new Date(o.getTime()-864e5),r={Today:[],Yesterday:[],Earlier:[]};for(let s of e)s.createdAt>=o.getTime()?r.Today.push(s):s.createdAt>=n.getTime()?r.Yesterday.push(s):r.Earlier.push(s);return["Today","Yesterday","Earlier"].filter(s=>r[s].length>0).map(s=>({label:s,entries:r[s]}))}function fn(e){let t=e.trim();return`${t?t.split(/\s+/).length:0} words \xB7 ${e.length} chars`}var Hi=globalThis.__ZCC_HOST_REACT_DOM__;var gn=Hi?.createPortal;var ji=new Set(["Shift","Control","Alt","Meta","AltGraph","CapsLock","NumLock","ScrollLock"]);function ho(){let e=typeof document<"u"?document.activeElement:null;if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement)return{kind:"input",element:e,start:e.selectionStart,end:e.selectionEnd};if(typeof window>"u"||typeof window.getSelection!="function")return{kind:"none"};let t=window.getSelection();return!t||t.rangeCount===0?{kind:"none"}:{kind:"dom",anchorNode:t.anchorNode,anchorOffset:t.anchorOffset,focusNode:t.focusNode,focusOffset:t.focusOffset,text:t.toString()}}function Fi(e,t){return e.kind!==t.kind?!1:e.kind==="input"?e.element===t.element&&e.start===t.start&&e.end===t.end:e.kind==="dom"?e.anchorNode===t.anchorNode&&e.anchorOffset===t.anchorOffset&&e.focusNode===t.focusNode&&e.focusOffset===t.focusOffset&&e.text===t.text:!0}function Ui(e){let t=e.nativeEvent;return t.button===2||(t.buttons&2)!==0||t.pointerType==="mouse"||t.pointerType==="touch"||t.pointerType==="pen"}function Vi(e,t){if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement){let r=e.selectionStart??0,s=e.selectionEnd??0;return r!==s?e.value.slice(r,s):""}if(typeof window>"u"||typeof window.getSelection!="function")return"";let o=window.getSelection();if(!o||o.isCollapsed||o.rangeCount===0)return"";let n=o.toString();if(!n)return"";if(t){let r=o.anchorNode?t.contains(o.anchorNode):!1,s=o.focusNode?t.contains(o.focusNode):!1;if(!r&&!s)return""}return n}function yo(e){return e.key==="ArrowDown"||e.key==="ArrowUp"||e.key==="Tab"&&!e.shiftKey}function zi(e,t,o){return!(t||ji.has(e.key)||o&&yo(e))}function Bi(e,t,o){let n=()=>{t()||o(!1)},r=()=>{t()||Fi(e,ho())||o(!1)};return document.addEventListener("input",n,!0),document.addEventListener("selectionchange",r),()=>{document.removeEventListener("input",n,!0),document.removeEventListener("selectionchange",r)}}function $i(e,t,o,n){let r=()=>!!e.current?.contains(document.activeElement),s=()=>!!n?.current?.contains(document.activeElement),d=m=>{e.current&&!e.current.contains(m.target)&&t(!1)},a=m=>{m.key==="Escape"?(m.preventDefault(),t(!0)):o&&zi(m,r(),s())&&t(!1)},l=m=>{let f=m.target;!f||e.current?.contains(f)||n?.current?.contains(f)||t(!1)},c=()=>t(!1);document.addEventListener("mousedown",d),document.addEventListener("keydown",a),document.addEventListener("focusin",l),window.addEventListener("scroll",c,!0),window.addEventListener("blur",c);let u=o?Bi(ho(),r,t):void 0;return()=>{document.removeEventListener("mousedown",d),document.removeEventListener("keydown",a),document.removeEventListener("focusin",l),window.removeEventListener("scroll",c,!0),window.removeEventListener("blur",c),u?.()}}function Gi(e,t,o,n=!1,r){A(()=>{if(e)return $i(t,o,n,r)},[e,t,o,n,r])}function Wi(e){e&&e.isConnected&&typeof e.focus=="function"&&e.focus({preventScroll:!0})}function kt(e){let[t,o]=b(null),n=x(null),r=x(null),s=x(e?.onCopied),d=x(e?.onCopyFailed);s.current=e?.onCopied,d.current=e?.onCopyFailed;let a=S((u=!1)=>{let m=r.current;r.current=null,o(null),u&&Wi(m)},[]),l=S(u=>{let m=Vi(u.target,u.currentTarget);if(!m){r.current=null,o(null);return}u.preventDefault(),u.stopPropagation();let f=typeof document<"u"?document.activeElement:null,g=f instanceof HTMLElement&&f!==document.body?f:u.target instanceof HTMLElement?u.target:u.currentTarget;r.current=g,o({x:u.clientX,y:u.clientY,text:m,openedByPointer:Ui(u),sourceElement:g})},[]),c=S(async()=>{if(!t)return;let u=t.text;a(!0),await Te(u)?s.current?.():d.current?.()},[a,t]);return Gi(!!t,n,a,!!t?.openedByPointer,r),{menu:t,menuRef:n,closeMenu:a,handleContextMenu:l,handleCopySelection:c}}var vo=8,Yi=156,Ki=44,qi=1024,Zi=768;function Xi(e){let t=typeof window<"u"&&window.innerWidth>0?window.innerWidth:qi,o=typeof window<"u"&&window.innerHeight>0?window.innerHeight:Zi;return{left:Math.max(vo,Math.min(e.x,t-Yi)),top:Math.max(vo,Math.min(e.y,o-Ki))}}function Ji({buttonRef:e,onCopy:t}){return p("button",{ref:e,type:"button",role:"menuitem",className:"ds-context-menu-item",onClick:t,children:[i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1Zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 16H8V7h11v14Z"})}),i("span",{children:"Copy"})]})}function Nt({menu:e,menuRef:t,onCopy:o}){let n=x(null);if(A(()=>{if(!e)return;if(!e.openedByPointer){n.current?.focus({preventScroll:!0});return}let a=l=>{yo(l)&&(t.current&&t.current.contains(document.activeElement)||!e.sourceElement||!e.sourceElement.contains(document.activeElement)||(l.preventDefault(),n.current?.focus({preventScroll:!0})))};return document.addEventListener("keydown",a),()=>document.removeEventListener("keydown",a)},[e,t]),!e)return null;let{left:r,top:s}=Xi(e),d=i("div",{ref:t,className:"ds-context-menu",role:"menu","aria-label":"Selection actions",style:{left:r,top:s},onMouseDown:a=>a.preventDefault(),children:i(Ji,{buttonRef:n,onCopy:o})});return typeof gn=="function"&&typeof document<"u"&&document.body?gn(d,document.body):d}function xo(e){return e?e.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]+/gu)||[]:[]}var So=1200;function Lt(e,t){if(!e&&!t)return[];if(e===t)return[{type:"unchanged",text:e}];if(!e)return[{type:"added",text:t}];if(!t)return[{type:"removed",text:e}];let o=xo(e),n=xo(t),r=o.length,s=n.length;if(r>So||s>So)return[{type:"removed",text:e},{type:"added",text:t}];let d=s+1,a=new Uint32Array((r+1)*d);for(let f=1;f<=r;f++){let g=f*d,v=(f-1)*d,h=o[f-1];for(let y=1;y<=s;y++)if(h===n[y-1])a[g+y]=a[v+(y-1)]+1;else{let E=a[g+(y-1)],w=a[v+y];a[g+y]=E>w?E:w}}let l=[],c=r,u=s;for(;c>0||u>0;){let f=c*d,g=(c-1)*d;c>0&&u>0&&o[c-1]===n[u-1]?(l.push({type:"unchanged",text:o[c-1]}),c--,u--):u>0&&(c===0||a[f+(u-1)]>=a[g+u])?(l.push({type:"added",text:n[u-1]}),u--):c>0&&(u===0||a[f+(u-1)]<a[g+u])&&(l.push({type:"removed",text:o[c-1]}),c--)}l.reverse();let m=[];for(let f of l)m.length>0&&m[m.length-1].type===f.type?m[m.length-1].text+=f.text:m.push({...f});return m}function Qi({rawText:e,outputText:t,onContextMenu:o}){let n=N(()=>Lt(e,t),[t,e]);return p("div",{className:"ds-history-text-card",children:[i("div",{className:"ds-pane-header",children:i("span",{className:"ds-pane-title",children:"Word Diff (Raw \u2192 Refined)"})}),i("div",{className:"ds-history-text-body","data-testid":"history-diff-view",onContextMenu:o,children:n.map((r,s)=>i("span",{className:r.type==="added"?"ds-diff-added":r.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:r.text},s))})]})}function es({entry:e,hasDistinctOutput:t,onContextMenu:o}){let n=e.kind==="refinement"?"Original Input":t?"Raw Transcript":"Transcript";return p(F,{children:[t?p("div",{className:"ds-history-text-card",children:[p("div",{className:"ds-pane-header",children:[i("span",{className:"ds-pane-title",children:"Refined Output"}),i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:fn(e.outputText)})]}),i("div",{className:"ds-history-text-body",onContextMenu:o,children:e.outputText})]}):null,p("div",{className:"ds-history-text-card",children:[p("div",{className:"ds-pane-header",children:[i("span",{className:"ds-pane-title",children:n}),i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:fn(e.rawText)})]}),i("div",{className:"ds-history-text-body",onContextMenu:o,children:e.rawText})]})]})}function ts({customPrompt:e,onContextMenu:t}){return p("div",{className:"ds-history-text-card",children:[i("div",{className:"ds-pane-header",children:i("span",{className:"ds-pane-title",children:"Custom Instructions"})}),i("div",{className:"ds-history-text-body",style:{fontSize:12,color:"var(--ds-text-muted)"},onContextMenu:t,children:e})]})}function wo({entry:e,hasDistinctOutput:t,showDiff:o,onStatusNotice:n}){let r=kt({onCopied:()=>n?.("Selected text copied to clipboard!"),onCopyFailed:()=>n?.("Failed to copy to clipboard.")});return p(F,{children:[e.customPrompt?i(ts,{customPrompt:e.customPrompt,onContextMenu:r.handleContextMenu}):null,o&&t?i(Qi,{rawText:e.rawText,outputText:e.outputText,onContextMenu:r.handleContextMenu}):i(es,{entry:e,hasDistinctOutput:t,onContextMenu:r.handleContextMenu}),i(Nt,{menu:r.menu,menuRef:r.menuRef,onCopy:()=>void r.handleCopySelection()})]})}function ns({entry:e,projectName:t,onOpenThread:o}){let n=Dt(e.audioDurationMs),r=Dt(e.processingDurationMs);return p(F,{children:[p("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"},children:[p("div",{className:"ds-history-meta-row",children:[i("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:Mt(e)}),i("span",{className:"ds-source-badge",children:At[e.source]??e.source}),t?i("span",{className:"ds-badge ds-badge-project",children:t}):null,i("span",{children:go(e.createdAt)})]}),e.threadId&&o?i("button",{type:"button",className:"ds-btn",style:{padding:"4px 9px",fontSize:11},onClick:()=>o(e.threadId),children:"Open thread"}):null]}),p("div",{className:"ds-history-meta-row",children:[e.sttProvider?p("span",{className:"ds-pill",children:["STT: ",mn[e.sttProvider]??e.sttProvider,e.sttModel?` (${e.sttModel})`:""]}):null,e.llmProvider?p("span",{className:"ds-pill",children:["LLM: ",mn[e.llmProvider]??e.llmProvider,e.llmModel?` (${e.llmModel})`:""]}):null,n?p("span",{className:"ds-pill",children:["Recorded: ",n]}):null,r?p("span",{className:"ds-pill",children:["Processed: ",r]}):null]})]})}function os({entry:e,primaryText:t,hasDistinctOutput:o,showDiff:n,copiedTarget:r,onToggleDiff:s,onCopyText:d,onLoadIntoStudio:a,onInsertIntoComposer:l,onToggleStar:c,onDelete:u}){return p("div",{className:"ds-history-actions-bar",children:[i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:()=>a(e),children:"Load into Studio"}),i("button",{type:"button",className:"ds-btn",onClick:()=>l(t),children:"Insert into Composer"}),i("button",{type:"button",className:"ds-btn",onClick:()=>d(t,"output"),children:r==="output"?"Copied":o?"Copy Output":"Copy"}),o?p(F,{children:[i("button",{type:"button",className:"ds-btn",onClick:()=>d(e.rawText,"raw"),children:r==="raw"?"Copied Raw":"Copy Raw"}),i("button",{type:"button",className:"ds-btn","aria-pressed":n,onClick:s,children:n?"View Clean":"View Diff"})]}):null,p("button",{type:"button",className:"ds-btn","aria-pressed":e.starred,onClick:()=>c(e),children:[i("span",{className:e.starred?"ds-star-active":void 0,children:e.starred?"\u2605":"\u2606"}),i("span",{children:e.starred?"Starred":"Star"})]}),i("button",{type:"button",className:"ds-btn ds-btn-danger",style:{marginLeft:"auto"},onClick:()=>u(e),children:"Delete"})]})}function Eo({entry:e,projectName:t,showDiff:o,onToggleDiff:n,onCopyText:r,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l,onOpenThread:c,onStatusNotice:u,copiedTarget:m}){let f=e.rawText!==e.outputText,g=e.outputText||e.rawText;return p("section",{className:"ds-history-detail-pane","aria-label":"Activity details",children:[p("div",{className:"ds-history-detail-header",children:[i(ns,{entry:e,projectName:t,onOpenThread:c}),i(os,{entry:e,primaryText:g,hasDistinctOutput:f,showDiff:o,copiedTarget:m,onToggleDiff:n,onCopyText:r,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l})]}),e.refineNotice?p("div",{role:"status",style:{padding:"8px 12px",borderRadius:6,background:"rgba(234, 179, 8, 0.1)",border:"1px solid rgba(234, 179, 8, 0.3)",color:"#fde047",fontSize:12},children:["Cleanup fallback: ",e.refineNotice.message]}):null,i(wo,{entry:e,hasDistinctOutput:f,showDiff:o,onStatusNotice:u})]})}var bn=`
  .ds-context-menu {
    --ds-panel-bg: var(--bg-panel, #1c1f26);
    --ds-border-strong: var(--border-strong, #3d4350);
    --ds-text: var(--text-primary, #dde3ec);
    --ds-text-muted: var(--text-muted, #8a93a3);
    --ds-accent: var(--accent, #3b82f6);
    --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    --ds-radius-sm: 5px;
    --ds-radius-md: 7px;

    position: fixed;
    z-index: 1000;
    min-width: 140px;
    padding: 4px;
    border-radius: var(--ds-radius-md);
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border-strong);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.48);
    font-family: var(--ds-font);
    display: flex;
    flex-direction: column;
  }

  .ds-context-menu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 10px;
    border: 0;
    border-radius: var(--ds-radius-sm);
    background: transparent;
    color: var(--ds-text);
    font-size: 12.5px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    transition: background 0.1s, color 0.1s;
  }
  .ds-context-menu-item:hover {
    background: color-mix(in srgb, var(--ds-accent) 18%, transparent);
    color: var(--ds-text);
  }
  .ds-context-menu-item svg {
    width: 14px;
    height: 14px;
    fill: currentColor;
    color: var(--ds-text-muted);
    flex-shrink: 0;
  }
  .ds-context-menu-item:hover svg {
    color: var(--ds-accent);
  }
`,it=`
  .ds-container {
    --ds-bg: var(--bg-base, #15171c);
    --ds-panel-bg: var(--bg-panel, #1c1f26);
    --ds-panel-elevated: color-mix(in srgb, var(--ds-panel-bg) 94%, #ffffff);
    --ds-input-bg: var(--bg-input, #101216);
    --ds-hover-bg: var(--bg-hover, rgba(255, 255, 255, 0.05));
    --ds-border: var(--border, #2b2f38);
    --ds-border-strong: var(--border-strong, #3d4350);
    --ds-text: var(--text-primary, #dde3ec);
    --ds-text-muted: var(--text-muted, #8a93a3);
    --ds-text-subtle: var(--text-subtle, #64748b);
    --ds-accent: var(--accent, #3b82f6);
    --ds-accent-hover: var(--accent-hover, color-mix(in srgb, var(--ds-accent) 88%, #ffffff));
    --ds-accent-ink: var(--accent-foreground, #ffffff);
    --ds-danger: var(--danger, #ef7a6b);
    --ds-success: var(--success, #46c2ad);
    --ds-warning: #eab308;
    --ds-focus: var(--focus-ring, var(--ds-accent));
    --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    --ds-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace);
    --ds-radius-sm: 5px;
    --ds-radius-md: 7px;
    --ds-radius-lg: 12px;

    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    min-width: 0;
    background-color: var(--ds-bg);
    color: var(--ds-text);
    font-family: var(--ds-font);
    font-size: 13px;
    line-height: 1.5;
    overflow: hidden;
    box-sizing: border-box;
    container-type: inline-size;
    container-name: ds-studio;
  }

  .ds-container *,
  .ds-container *::before,
  .ds-container *::after {
    box-sizing: border-box;
  }

  .ds-container :where(button, select, input, textarea) {
    font-family: inherit;
    color: inherit;
  }

  .ds-container :focus-visible {
    outline: 2px solid var(--ds-focus);
    outline-offset: 1px;
  }

  /* \u2500\u2500\u2500 Header \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    border-bottom: 1px solid var(--ds-border);
    background-color: var(--ds-bg);
    flex-shrink: 0;
    gap: 12px;
    min-width: 0;
  }

  .ds-header-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .ds-header-title {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--ds-accent);
    letter-spacing: -0.015em;
    white-space: nowrap;
  }

  .ds-header-title-mark {
    width: 21px;
    height: 21px;
    border-radius: 6px;
    display: inline-grid;
    place-items: center;
    background: color-mix(in srgb, var(--ds-accent) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--ds-accent) 38%, transparent);
    color: var(--ds-accent);
    flex-shrink: 0;
  }

  .ds-header-title-mark svg {
    width: 12px;
    height: 12px;
    fill: currentColor;
  }

  .ds-header-divider {
    width: 1px;
    height: 18px;
    background: var(--ds-border-strong);
    flex-shrink: 0;
    margin: 0 2px;
  }

  .ds-header-nav {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 8px;
  }

  .ds-header-tab {
    border: 1px solid transparent;
    background: transparent;
    color: var(--ds-text-muted);
    font-size: 12px;
    font-weight: 500;
    padding: 4px 12px;
    border-radius: 5px;
    cursor: pointer;
    transition: background 0.12s, color 0.12s, border-color 0.12s, box-shadow 0.12s;
  }
  .ds-header-tab:hover {
    color: var(--ds-text);
    background: var(--ds-hover-bg);
  }
  .ds-header-tab.active {
    background: var(--ds-panel-bg);
    border-color: color-mix(in srgb, var(--ds-accent) 45%, var(--ds-border-strong));
    color: var(--ds-text);
    font-weight: 600;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
  }

  .ds-badge {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: var(--ds-radius-sm);
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border);
    color: var(--ds-text-muted);
    font-weight: 500;
    white-space: nowrap;
  }

  .ds-badge-project {
    color: var(--ds-text-muted);
  }

  .ds-header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  /* \u2500\u2500\u2500 Buttons \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: var(--ds-radius-md);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid var(--ds-border);
    background: transparent;
    color: var(--ds-text);
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    user-select: none;
    white-space: nowrap;
  }
  .ds-btn:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
  }
  .ds-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ds-btn-ghost {
    border-color: transparent;
    background: transparent;
    color: var(--ds-text-muted);
    padding: 4px 8px;
  }
  .ds-btn-ghost:hover:not(:disabled) {
    background: var(--ds-hover-bg);
    border-color: transparent;
    color: var(--ds-text);
  }
  .ds-btn-ghost[aria-pressed="true"] {
    background: var(--ds-panel-bg);
    color: var(--ds-text);
  }

  .ds-container .ds-btn-primary {
    background: var(--ds-accent);
    color: var(--ds-accent-ink);
    border-color: var(--ds-accent);
    font-weight: 600;
  }
  .ds-container .ds-btn-primary:hover:not(:disabled) {
    background: var(--ds-accent-hover);
    border-color: var(--ds-accent-hover);
    color: var(--ds-accent-ink);
  }

  .ds-btn-danger {
    color: var(--ds-danger);
    border-color: color-mix(in srgb, var(--ds-danger) 45%, transparent);
  }
  .ds-btn-danger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ds-danger) 12%, transparent);
    border-color: var(--ds-danger);
  }

  .ds-btn-insert {
    width: 100%;
    height: 34px;
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
    color: var(--ds-text);
    font-weight: 600;
    border-radius: 8px;
  }
  .ds-btn-insert:hover:not(:disabled) {
    border-color: var(--ds-accent);
    background: var(--ds-panel-elevated);
  }

  /* \u2500\u2500\u2500 Banners \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-overwrite-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 16px;
    background: color-mix(in srgb, var(--ds-accent) 12%, var(--ds-panel-bg));
    border-bottom: 1px solid color-mix(in srgb, var(--ds-accent) 35%, var(--ds-border));
    font-size: 12px;
    flex-shrink: 0;
  }
  .ds-overwrite-actions {
    display: flex;
    gap: 6px;
  }

  .ds-banner-stack {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
  }

  .ds-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    border-radius: var(--ds-radius-md);
    font-size: 12px;
    line-height: 1.4;
  }
  .ds-banner-error {
    background: color-mix(in srgb, var(--ds-danger) 12%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-danger) 35%, transparent);
    color: var(--ds-danger);
  }
  .ds-banner-warn {
    background: color-mix(in srgb, var(--ds-warning) 10%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-warning) 30%, transparent);
    color: #fde047;
  }

  /* \u2500\u2500\u2500 Main Studio Split: Framed Stage + Docked Control Panel \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-studio-workspace {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 304px;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-stage {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px;
    min-height: 0;
    min-width: 0;
    background:
      radial-gradient(900px 420px at 50% 0%, color-mix(in srgb, var(--ds-accent) 6%, transparent), transparent 70%),
      var(--ds-bg);
    overflow: hidden;
  }

  /* Framed Stage Panels */
  .ds-panel {
    flex: 1;
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    border-radius: var(--ds-radius-lg);
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
    overflow: hidden;
    transition: border-color 0.15s ease;
  }

  .ds-panel-draft {
    flex: 0.88;
    background: var(--ds-input-bg);
  }
  .ds-panel-draft:focus-within {
    border-color: var(--ds-border-strong);
  }

  .ds-panel-result {
    flex: 1.12;
    background: var(--ds-panel-elevated);
    border-color: color-mix(in srgb, var(--ds-accent) 26%, var(--ds-border));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.04),
      0 10px 28px rgba(0, 0, 0, 0.3);
  }
  .ds-panel-result:focus-within {
    border-color: color-mix(in srgb, var(--ds-accent) 44%, var(--ds-border-strong));
  }

  .ds-panel-head {
    height: 40px;
    padding: 0 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid var(--ds-border);
    background: rgba(255, 255, 255, 0.02);
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-panel-title-group {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .ds-panel-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ds-text-subtle);
    flex-shrink: 0;
  }
  .ds-panel-result .ds-panel-dot {
    background: var(--ds-accent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--ds-accent) 60%, transparent);
  }

  .ds-word-pill {
    font-size: 11px;
    color: var(--ds-text-muted);
    font-variant-numeric: tabular-nums;
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--ds-border);
    white-space: nowrap;
  }

  .ds-panel-foot {
    height: 36px;
    padding: 0 14px;
    border-top: 1px solid var(--ds-border);
    background: rgba(0, 0, 0, 0.14);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-foot-status {
    font-size: 11.5px;
    color: var(--ds-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ds-foot-hint {
    font-size: 11px;
    color: var(--ds-text-subtle);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .ds-pipeline-bridge {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    height: 22px;
    position: relative;
  }
  .ds-pipeline-bridge::before {
    content: "";
    position: absolute;
    left: 16px;
    right: 16px;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--ds-border), transparent);
    z-index: 0;
  }
  .ds-pipeline-chip {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 2px 11px;
    border-radius: 999px;
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border-strong);
    font-size: 11.5px;
    color: var(--ds-text-muted);
    white-space: nowrap;
  }

  /* Generic .ds-pane (preserved for HistoryDetailPane and LocalWhisperSettings) */
  .ds-pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    background: var(--ds-panel-bg);
    overflow: hidden;
  }

  .ds-pane-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--ds-border);
    background: rgba(255, 255, 255, 0.02);
    color: var(--ds-text-muted);
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-pane-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ds-text);
    margin: 0;
    white-space: nowrap;
  }

  .ds-pane-meta {
    font-size: 12px;
    color: var(--ds-text-muted);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .ds-pane-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .ds-seg {
    display: inline-flex;
    padding: 2px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    margin-right: 4px;
  }
  .ds-seg button {
    background: transparent;
    border: 0;
    padding: 3px 9px;
    border-radius: 5px;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    color: var(--ds-text-muted);
    transition: background 0.12s, color 0.12s;
  }
  .ds-seg button:hover:not(:disabled) {
    color: var(--ds-text);
  }
  .ds-seg button[aria-pressed="true"] {
    background: var(--ds-panel-elevated);
    color: var(--ds-text);
    font-weight: 600;
  }
  .ds-seg button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .ds-textarea {
    flex: 1;
    width: 100%;
    background: transparent;
    border: none;
    padding: 14px 18px;
    color: var(--ds-text);
    font-family: var(--ds-mono);
    font-size: 13.5px;
    line-height: 1.7;
    resize: none;
    outline: none;
    overflow-y: auto;
  }
  .ds-textarea.ds-result-textarea {
    font-family: var(--ds-font);
    font-size: 14.5px;
    line-height: 1.68;
  }
  .ds-textarea::placeholder {
    color: var(--ds-text-subtle);
  }
  .ds-textarea:focus-visible {
    outline: none;
  }

  .ds-output-view {
    flex: 1;
    width: 100%;
    padding: 14px 18px;
    color: var(--ds-text);
    font-family: var(--ds-mono);
    font-size: 13.5px;
    line-height: 1.7;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    user-select: text;
  }

  .ds-diff-added {
    background-color: color-mix(in srgb, var(--ds-success) 16%, transparent);
    color: var(--ds-success);
    border-radius: 3px;
    padding: 1px 2px;
  }

  .ds-diff-removed {
    background-color: color-mix(in srgb, var(--ds-danger) 14%, transparent);
    color: var(--ds-danger);
    text-decoration: line-through;
    border-radius: 3px;
    padding: 1px 2px;
  }

  .ds-diff-unchanged {
    color: inherit;
  }

  /* \u2500\u2500\u2500 Right Docked Control Panel (Inspector) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-inspector {
    display: flex;
    flex-direction: column;
    background: color-mix(in srgb, var(--ds-panel-bg) 52%, var(--ds-bg));
    border-left: 1px solid var(--ds-border);
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-inspector-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
  }

  .ds-ins-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ds-ins-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .ds-ins-label {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ds-text-muted);
  }

  .ds-ins-substatus {
    font-size: 11px;
    color: var(--ds-text-subtle);
  }

  .ds-voice-card {
    padding: 10px;
    border-radius: 10px;
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ds-mic-trigger {
    width: 100%;
    height: 36px;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--ds-danger) 40%, var(--ds-border-strong));
    background: color-mix(in srgb, var(--ds-danger) 10%, var(--ds-input-bg));
    color: #fca5a5;
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    transition: background 0.14s, border-color 0.14s, color 0.14s, box-shadow 0.14s;
  }
  .ds-mic-trigger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ds-danger) 18%, var(--ds-input-bg));
    border-color: var(--ds-danger);
    color: #ffffff;
  }
  .ds-mic-trigger:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-mic-trigger.live {
    background: var(--ds-danger);
    border-color: var(--ds-danger);
    color: #ffffff;
    box-shadow: 0 0 16px color-mix(in srgb, var(--ds-danger) 38%, transparent);
  }
  .ds-mic-trigger svg {
    width: 15px;
    height: 15px;
    fill: currentColor;
    flex-shrink: 0;
  }

  .ds-recline {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ds-danger);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
  }

  .ds-meter-bar {
    flex: 1;
    height: 5px;
    background: var(--ds-input-bg);
    border-radius: 99px;
    overflow: hidden;
    min-width: 0;
  }

  .ds-meter-fill {
    height: 100%;
    background: var(--ds-danger);
    border-radius: 99px;
    transition: width 0.08s ease;
  }

  .ds-transcribing-line {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ds-text-muted);
    font-size: 11.5px;
  }

  .ds-popover-hint {
    font-size: 11px;
    color: var(--ds-text-muted);
    line-height: 1.4;
  }

  .ds-preset-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .ds-preset-card {
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    border-radius: 9px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    cursor: pointer;
    display: flex;
    align-items: flex-start;
    gap: 9px;
    transition: background 0.12s, border-color 0.12s;
  }
  .ds-preset-card:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
  }
  .ds-preset-card:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-preset-card.active {
    background: color-mix(in srgb, var(--ds-accent) 12%, var(--ds-panel-bg));
    border-color: color-mix(in srgb, var(--ds-accent) 55%, var(--ds-border));
  }

  .ds-preset-icon {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.04);
    display: grid;
    place-items: center;
    font-size: 12px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .ds-preset-card.active .ds-preset-icon {
    background: color-mix(in srgb, var(--ds-accent) 18%, transparent);
  }

  .ds-preset-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ds-text);
    line-height: 1.3;
  }
  .ds-preset-desc {
    font-size: 11px;
    color: var(--ds-text-muted);
    line-height: 1.35;
    margin-top: 2px;
  }

  .ds-tone-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
  }

  .ds-tone-chip {
    padding: 6px 8px;
    border-radius: 7px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text-muted);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    text-align: center;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .ds-tone-chip:hover:not(:disabled) {
    color: var(--ds-text);
    border-color: var(--ds-border-strong);
  }
  .ds-tone-chip:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-tone-chip.active {
    background: color-mix(in srgb, var(--ds-accent) 14%, var(--ds-panel-bg));
    border-color: color-mix(in srgb, var(--ds-accent) 50%, var(--ds-border));
    color: var(--ds-text);
    font-weight: 600;
  }

  .ds-model-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .ds-refresh-btn {
    width: 30px;
    height: 30px;
    border-radius: var(--ds-radius-md);
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text-muted);
    cursor: pointer;
    display: inline-grid;
    place-items: center;
    font-size: 13px;
    flex-shrink: 0;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .ds-refresh-btn:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
    color: var(--ds-text);
  }
  .ds-refresh-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ds-custom-prompt-input {
    width: 100%;
    min-height: 68px;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text);
    font-size: 12px;
    line-height: 1.5;
    resize: vertical;
    outline: none;
  }
  .ds-custom-prompt-input:focus {
    border-color: var(--ds-accent);
  }
  .ds-custom-prompt-input::placeholder {
    color: var(--ds-text-subtle);
  }

  .ds-autoclean-toggle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
    user-select: none;
    font-size: 12px;
    color: var(--ds-text-muted);
  }
  .ds-autoclean-toggle:hover {
    color: var(--ds-text);
  }
  .ds-autoclean-toggle input {
    margin: 0;
    cursor: pointer;
    accent-color: var(--ds-accent);
  }

  .ds-inspector-foot {
    padding: 12px 14px;
    border-top: 1px solid var(--ds-border);
    background: var(--ds-bg);
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }

  .ds-run-btn {
    position: relative;
    overflow: hidden;
    flex-shrink: 0;
    width: 100%;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 14px;
    border-radius: 9px;
    font-size: 12.5px;
  }

  .ds-container .ds-btn-primary.ds-run-btn.is-loading:disabled {
    opacity: 1;
    cursor: progress;
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--ds-accent) 45%, transparent), 0 0 14px color-mix(in srgb, var(--ds-accent) 28%, transparent);
    animation: ds-btn-pulse 1.5s ease-in-out infinite;
  }

  .ds-run-btn.is-loading::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 20%,
      rgba(255, 255, 255, 0.24) 50%,
      transparent 80%
    );
    transform: translateX(-100%);
    animation: ds-btn-shimmer 1.4s ease-in-out infinite;
    pointer-events: none;
  }

  .ds-run-spinner {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    border: 2px solid currentColor;
    border-right-color: transparent;
    display: inline-block;
    flex-shrink: 0;
    animation: ds-spin-anim 0.75s linear infinite;
  }

  @keyframes ds-btn-shimmer {
    from { transform: translateX(-100%); }
    to { transform: translateX(100%); }
  }

  @keyframes ds-btn-pulse {
    0%, 100% { filter: brightness(1); }
    50% { filter: brightness(1.08); }
  }

  .ds-container .ds-kbd {
    font-family: var(--ds-mono);
    font-size: 11px;
    font-weight: 500;
    background: color-mix(in srgb, currentColor 16%, transparent);
    border: 1px solid color-mix(in srgb, currentColor 32%, transparent);
    border-bottom-width: 2px;
    border-radius: 4px;
    box-shadow: none;
    padding: 0 5px;
    color: inherit;
    line-height: 1.4;
  }

  .ds-notice {
    color: var(--ds-accent);
    font-weight: 500;
  }
  .ds-notice-success {
    color: var(--ds-success);
    font-weight: 500;
  }

  /* \u2500\u2500\u2500 Selection Context Menu \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
${bn}

  /* \u2500\u2500\u2500 Form Controls (Inspector / Settings compatibility) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-field-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
  }

  .ds-field-label {
    font-size: 11px;
    font-weight: 500;
    color: var(--ds-text-muted);
  }

  .ds-select {
    width: 100%;
    padding: 6px 8px;
    background-color: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    color: var(--ds-text);
    font-size: 12px;
    outline: none;
    cursor: pointer;
    transition: border-color 0.12s;
    min-width: 0;
  }
  .ds-select:hover:not(:disabled) {
    border-color: var(--ds-border-strong);
  }
  .ds-select:focus {
    border-color: var(--ds-accent);
  }
  .ds-select:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .ds-select option,
  .ds-select optgroup {
    background-color: var(--ds-panel-bg);
    color: var(--ds-text);
  }

  /* \u2500\u2500\u2500 Settings View \u2014 Flat Console with Sticky Nav \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-settings-shell {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    min-width: 0;
    width: 100%;
    background: var(--ds-bg);
    overflow: hidden;
  }

  .ds-settings-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 24px;
    border-bottom: 1px solid var(--ds-border);
    background: var(--ds-bg);
    flex-shrink: 0;
  }

  .ds-settings-heading-group {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px 12px;
    min-width: 0;
  }

  .ds-settings-title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.015em;
  }

  .ds-settings-subtitle {
    font-size: 12.5px;
    color: var(--ds-text-muted);
  }

  .ds-settings-topbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }

  .ds-settings-status {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--ds-text-muted);
  }

  .ds-settings-body {
    display: grid;
    grid-template-columns: 210px minmax(0, 1fr);
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-settings-nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 16px 12px;
    border-right: 1px solid var(--ds-border);
    background: var(--ds-bg);
    overflow-y: auto;
  }

  .ds-settings-nav-item {
    display: flex;
    align-items: center;
    width: 100%;
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: var(--ds-radius-md);
    padding: 6px 10px;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--ds-text-muted);
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }
  .ds-settings-nav-item:hover {
    background: var(--ds-hover-bg);
    color: var(--ds-text);
  }
  .ds-settings-nav-item[aria-current="true"] {
    background: var(--ds-panel-bg);
    color: var(--ds-text);
    font-weight: 600;
    box-shadow: inset 2px 0 0 var(--ds-accent);
  }

  .ds-settings-scroll {
    flex: 1;
    min-width: 0;
    overflow-y: auto;
    scroll-behavior: smooth;
    padding: 4px 32px 48px;
  }

  .ds-settings-content {
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  .ds-settings-section {
    padding: 24px 0;
    border-bottom: 1px solid var(--ds-border);
    display: flex;
    flex-direction: column;
    gap: 4px;
    scroll-margin-top: 8px;
  }
  .ds-settings-section:last-child {
    border-bottom: 0;
  }

  .ds-settings-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 8px;
  }

  .ds-settings-section-title {
    margin: 0;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.01em;
  }

  .ds-settings-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(240px, 340px);
    gap: 8px 32px;
    align-items: start;
    padding: 12px 0;
  }
  .ds-settings-row + .ds-settings-row {
    border-top: 1px solid color-mix(in srgb, var(--ds-border) 55%, transparent);
  }
  .ds-settings-row.stacked {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .ds-settings-row-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    max-width: 60ch;
  }

  .ds-settings-row-label {
    font-size: 13px;
    font-weight: 500;
    color: var(--ds-text);
    line-height: 1.4;
  }

  .ds-settings-row-help {
    font-size: 12px;
    color: var(--ds-text-muted);
    line-height: 1.45;
  }

  .ds-settings-row-control {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    justify-self: stretch;
  }
  .ds-settings-row-control.end {
    align-items: flex-end;
    justify-content: center;
  }
  .ds-settings-row-control.inline-end {
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
  }
  .ds-settings-row-control.disabled {
    opacity: 0.5;
  }

  .ds-settings-note {
    margin: 0;
    font-size: 12.5px;
    color: var(--ds-text-muted);
    max-width: 60ch;
    line-height: 1.5;
  }

  .ds-settings-confirm {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: var(--ds-radius-md);
    background: color-mix(in srgb, var(--ds-danger) 10%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-danger) 35%, transparent);
  }

  /* Flatten embedded card markup (LocalWhisperSettings, VisibilitySettingsSection, toggle/volume cards) */
  .ds-settings-content .ds-pane {
    border: 0;
    border-radius: 0;
    background: transparent;
    padding: 0;
    overflow: visible;
  }
  .ds-settings-content .ds-pane-header {
    padding: 0 0 12px;
    border-bottom: 0;
    background: transparent;
  }
  .ds-settings-content .ds-pane-title {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.01em;
  }
  .ds-settings-content .ds-pane > div {
    padding-left: 0 !important;
    padding-right: 0 !important;
  }
  .ds-settings-content .ds-toggle-card,
  .ds-settings-content .ds-volume-card {
    background: transparent;
    border: 0;
    border-radius: 0;
    padding: 0;
  }
  .ds-settings-content .ds-custom-prompt-input {
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    padding: 8px 10px;
    min-height: 76px;
    resize: vertical;
    width: 100%;
    font-family: var(--ds-mono);
    font-size: 12.5px;
    line-height: 1.55;
  }
  .ds-settings-content .ds-custom-prompt-input:focus {
    border-color: var(--ds-accent);
  }

  @container ds-studio (max-width: 820px) {
    .ds-studio-workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .ds-stage {
      padding: 12px;
      gap: 10px;
    }
    .ds-inspector {
      border-left: 0;
      border-top: 1px solid var(--ds-border);
      max-height: 44%;
    }
  }

  @container ds-studio (max-width: 780px) {
    .ds-settings-topbar {
      padding: 12px 16px;
      flex-wrap: wrap;
    }
    .ds-settings-body {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    .ds-settings-nav {
      flex-direction: row;
      align-items: center;
      border-right: 0;
      border-bottom: 1px solid var(--ds-border);
      padding: 8px 12px;
      overflow-x: auto;
      overflow-y: hidden;
      gap: 4px;
    }
    .ds-settings-nav-item {
      width: auto;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ds-settings-nav-item[aria-current="true"] {
      box-shadow: inset 0 -2px 0 var(--ds-accent);
    }
    .ds-settings-scroll {
      padding: 4px 16px 32px;
    }
    .ds-settings-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .ds-settings-row-control.end,
    .ds-settings-row-control.inline-end {
      align-items: flex-start;
      justify-content: flex-start;
    }
  }

  @media (max-width: 820px) {
    .ds-studio-workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .ds-stage {
      padding: 12px;
      gap: 10px;
    }
    .ds-inspector {
      border-left: 0;
      border-top: 1px solid var(--ds-border);
      max-height: 44%;
    }
  }

  @media (max-width: 780px) {
    .ds-settings-topbar {
      padding: 12px 16px;
      flex-wrap: wrap;
    }
    .ds-settings-body {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    .ds-settings-nav {
      flex-direction: row;
      align-items: center;
      border-right: 0;
      border-bottom: 1px solid var(--ds-border);
      padding: 8px 12px;
      overflow-x: auto;
      overflow-y: hidden;
      gap: 4px;
    }
    .ds-settings-nav-item {
      width: auto;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ds-settings-nav-item[aria-current="true"] {
      box-shadow: inset 0 -2px 0 var(--ds-accent);
    }
    .ds-settings-scroll {
      padding: 4px 16px 32px;
    }
    .ds-settings-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .ds-settings-row-control.end,
    .ds-settings-row-control.inline-end {
      align-items: flex-start;
      justify-content: flex-start;
    }
  }

  .ds-history-tab-panel {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* \u2500\u2500\u2500 Shared Layout & Pill Helpers (used by History view) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-workspace {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .ds-editor-canvas {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ds-bg);
    padding: 16px 20px;
    gap: 12px;
  }

  .ds-pill {
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--ds-hover-bg);
    font-size: 10px;
  }

  /* \u2500\u2500\u2500 Empty / Detached / Hidden States \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-empty-state {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 32px 24px;
    gap: 12px;
  }

  .ds-empty-card {
    max-width: 420px;
    padding: 22px 24px;
    border-radius: var(--ds-radius-lg);
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  .ds-empty-icon {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    color: var(--ds-text-muted);
    display: grid;
    place-items: center;
  }
  .ds-empty-icon svg {
    width: 18px;
    height: 18px;
    fill: currentColor;
  }

  @keyframes ds-spin-anim {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .ds-spin {
    display: inline-block;
    animation: ds-spin-anim 1.2s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .ds-meter-fill,
    .ds-btn,
    .ds-header-tab,
    .ds-mic-trigger,
    .ds-preset-card,
    .ds-tone-chip,
    .ds-panel {
      transition: none;
    }
    .ds-spin,
    .ds-run-spinner,
    .ds-container .ds-btn-primary.ds-run-btn.is-loading:disabled,
    .ds-run-btn.is-loading::after {
      animation: none;
    }
  }
`;var To=50,rs=180;function is(e){let[t,o]=b(""),[n,r]=b(""),[s,d]=b("all"),[a,l]=b("all"),[c,u]=b(!1),[m,f]=b(e?"project":"all"),[g,v]=b("");A(()=>{f(e?"project":"all"),v("")},[e]),A(()=>{let w=setTimeout(()=>r(t.trim()),rs);return()=>clearTimeout(w)},[t]);let h=e?m==="project"?e:null:g||null,y=!!(n||s!=="all"||a!=="all"||c||g),E=S(()=>{o(""),r(""),d("all"),l("all"),u(!1),v("")},[]);return{searchInput:t,setSearchInput:o,debouncedQuery:n,typeFilter:s,setTypeFilter:d,sourceFilter:a,setSourceFilter:l,starredOnly:c,setStarredOnly:u,scopeMode:m,setScopeMode:f,selectedProjectFilter:g,setSelectedProjectFilter:v,effectiveProjectId:h,hasActiveFilters:y,resetFilters:E}}function ss(e){let[t,o]=b([]),n=S(()=>{e.current.call(Hn).then(s=>{s&&Array.isArray(s.projects)&&o(s.projects)}).catch(()=>{})},[e]);A(()=>{n()},[n]);let r=N(()=>new Map(t.map(s=>[s.id,s.name])),[t]);return{projects:t,projectNameById:r,loadProjects:n}}function as(e,t,o,n,r){return S(async s=>{try{let d=await e.current.call(_n,{id:s.id,starred:!s.starred});if(!d?.ok||!d.entry){r?.("Could not update star status.");return}t&&!d.entry.starred?(o(a=>a.filter(l=>l.id!==s.id)),n(a=>Math.max(0,a-1))):o(a=>a.map(l=>l.id===s.id?d.entry:l))}catch{r?.("Could not update star status.")}},[r,e,o,n,t])}function ds(e,t,o,n){return S(async r=>{try{let s=await e.current.call(On,{id:r.id});if(!s?.ok||!s.deleted){n?.("Could not delete history entry.");return}t(d=>d.filter(a=>a.id!==r.id)),o(d=>Math.max(0,d-1)),n?.("History entry deleted.")}catch{n?.("Could not delete history entry.")}},[n,e,t,o])}function ls(e,t,o,n){let[r,s]=b(!1),d=S(async a=>{s(!0);try{let l=await e.current.call(ct,{projectId:t,includeStarred:a});if(!l?.ok){n?.("Could not clear history.");return}n?.(l.deletedCount===0?"No matching entries were cleared.":`Cleared ${l.deletedCount} history ${l.deletedCount===1?"entry":"entries"}.`),await o()}catch{n?.("Could not clear history.")}finally{s(!1)}},[t,n,o,e]);return{clearing:r,clearHistory:d}}function cs(e,t){let[o,n]=b([]),[r,s]=b(0),[d,a]=b(!1),[l,c]=b(!0),[u,m]=b(!0),[f,g]=b(!0),[v,h]=b(!1),[y,E]=b(null),w=x(0),C=S(async(R={})=>{let P=++w.current,M=R.append===!0;M?h(!0):g(!0),E(null);try{let T=await e.current.call(Ln,{query:t.query||void 0,type:t.type,source:t.source,projectId:t.projectId,starredOnly:t.starredOnly,limit:R.limit??To,offset:R.offset??0});if(w.current!==P)return;let B=Array.isArray(T?.entries)?T.entries:[];n(q=>M?[...q,...B]:B),s(typeof T?.total=="number"?T.total:B.length),a(!!T?.hasMore),c(T?.historyEnabled!==!1),m(T?.storageAvailable!==!1)}catch(T){if(w.current!==P)return;E(T instanceof Error?T.message:"Could not load activity history.")}finally{w.current===P&&(g(!1),h(!1))}},[t.projectId,t.query,t.source,t.starredOnly,t.type,e]);return{entries:o,setEntries:n,total:r,setTotal:s,hasMore:d,historyEnabled:l,storageAvailable:u,loading:f,loadingMore:v,error:y,fetchEntries:C}}function us({entriesRef:e,starredOnly:t,setEntries:o,setTotal:n,fetchEntries:r,loadProjects:s}){Q(jn,d=>{let a=d&&typeof d=="object"?d:{},l=Math.max(To,e.current.length);if(a.action==="deleted"&&typeof a.id=="string"){if(!e.current.some(c=>c.id===a.id))return;o(c=>c.filter(u=>u.id!==a.id)),n(c=>Math.max(0,c-1));return}if(a.action==="starred"&&typeof a.id=="string"&&typeof a.starred=="boolean"){let c=e.current.some(u=>u.id===a.id);t&&a.starred&&!c?r({offset:0,limit:l,append:!1}):c&&t&&!a.starred?(o(u=>u.filter(m=>m.id!==a.id)),n(u=>Math.max(0,u-1))):c&&o(u=>u.map(m=>m.id===a.id?{...m,starred:a.starred}:m));return}if(a.action==="settingsChanged"){r({offset:0,limit:l,append:!1});return}r({offset:0,limit:l,append:!1}),(!a.action||a.action==="recorded"||a.action==="cleared"||a.action==="pruned")&&s()})}function Io({rpc:e,projectId:t,onStatusNotice:o}){let n=x(e);n.current=e;let r=is(t),{projects:s,projectNameById:d,loadProjects:a}=ss(n),[l,c]=b(null),u=cs(n,{query:r.debouncedQuery,type:r.typeFilter,source:r.sourceFilter,projectId:r.effectiveProjectId,starredOnly:r.starredOnly}),m=x(u.entries);m.current=u.entries;let f=S(()=>u.fetchEntries({offset:0,append:!1}),[u.fetchEntries]);A(()=>{f()},[f]),us({entriesRef:m,starredOnly:r.starredOnly,setEntries:u.setEntries,setTotal:u.setTotal,fetchEntries:u.fetchEntries,loadProjects:a});let g=as(n,r.starredOnly,u.setEntries,u.setTotal,o),v=ds(n,u.setEntries,u.setTotal,o),{clearing:h,clearHistory:y}=ls(n,r.effectiveProjectId,f,o),E=N(()=>u.entries.length===0?null:u.entries.find(w=>w.id===l)??u.entries[0],[u.entries,l]);return{...r,...u,clearing:h,toggleStar:g,deleteEntry:v,clearHistory:y,projects:s,projectNameById:d,selectedEntry:E,setSelectedId:c}}var ps=`
  .ds-history-shell {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .ds-history-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 16px;
    background: rgba(234, 179, 8, 0.1);
    border-bottom: 1px solid rgba(234, 179, 8, 0.25);
    color: #fde047;
    font-size: 12px;
    flex-shrink: 0;
  }

  .ds-history-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    flex-shrink: 0;
  }

  .ds-history-search-wrap {
    position: relative;
    flex: 1 1 200px;
    min-width: 160px;
    max-width: 340px;
    display: flex;
    align-items: center;
  }

  .ds-history-search {
    width: 100%;
    padding: 6px 26px 6px 10px;
    border-radius: 6px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--text-primary, #e2e8f0);
    font-size: 12px;
    outline: none;
  }
  .ds-history-search:focus {
    border-color: var(--ds-accent);
    box-shadow: 0 0 0 1px var(--ds-accent);
  }

  .ds-history-search-clear {
    position: absolute;
    right: 6px;
    border: none;
    background: transparent;
    color: var(--ds-text-muted);
    cursor: pointer;
    font-size: 13px;
    line-height: 1;
    padding: 2px 4px;
  }
  .ds-history-search-clear:hover {
    color: var(--text-primary, #e2e8f0);
  }

  .ds-segmented {
    display: inline-flex;
    align-items: center;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 6px;
    padding: 2px;
    gap: 2px;
  }

  .ds-segmented-btn {
    border: none;
    background: transparent;
    color: var(--ds-text-muted);
    font-size: 11.5px;
    font-weight: 500;
    padding: 4px 9px;
    border-radius: 4px;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.12s, color 0.12s;
  }
  .ds-segmented-btn:hover {
    color: var(--text-primary, #e2e8f0);
  }
  .ds-segmented-btn.active {
    background: rgba(59, 130, 246, 0.2);
    color: var(--text-primary, #e2e8f0);
  }

  .ds-history-confirm-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 16px;
    background: rgba(239, 68, 68, 0.1);
    border-bottom: 1px solid rgba(239, 68, 68, 0.35);
    font-size: 12px;
    flex-shrink: 0;
  }

  .ds-history-split {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .ds-history-list-pane {
    width: 340px;
    border-right: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    flex-shrink: 0;
  }

  .ds-history-group-header {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 6px 12px;
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--ds-text-subtle);
    background: var(--ds-panel-bg);
    border-bottom: 1px solid var(--ds-border);
  }

  .ds-history-row {
    width: 100%;
    text-align: left;
    border: none;
    border-bottom: 1px solid var(--ds-border);
    background: transparent;
    color: var(--text-primary, #e2e8f0);
    padding: 10px 12px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 5px;
    transition: background 0.12s;
  }
  .ds-history-row:hover {
    background: rgba(255, 255, 255, 0.04);
  }
  .ds-history-row.selected {
    background: rgba(59, 130, 246, 0.14);
    box-shadow: inset 3px 0 0 var(--ds-accent);
  }

  .ds-history-row-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .ds-history-row-badges {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    flex-wrap: wrap;
  }

  .ds-history-snippet {
    font-size: 12.5px;
    line-height: 1.4;
    color: var(--text-primary, #e2e8f0);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }

  .ds-history-row-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    font-size: 10.5px;
    color: var(--ds-text-subtle);
  }

  .ds-history-detail-pane {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    padding: 16px;
    gap: 14px;
    background: var(--bg-base, #121417);
  }

  .ds-history-detail-header {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--ds-border);
  }

  .ds-history-meta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--ds-text-muted);
  }

  .ds-history-actions-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .ds-history-text-card {
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    background: var(--ds-panel-bg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .ds-history-text-body {
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-word;
    color: var(--text-primary, #e2e8f0);
    user-select: text;
    background: var(--ds-input-bg);
  }

  .ds-kind-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 4px;
    white-space: nowrap;
  }
  .ds-kind-dictation {
    background: rgba(59, 130, 246, 0.16);
    color: #93c5fd;
  }
  .ds-kind-dictation_cleanup {
    background: rgba(168, 85, 247, 0.16);
    color: #d8b4fe;
  }
  .ds-kind-refinement {
    background: rgba(34, 197, 94, 0.16);
    color: #86efac;
  }

  .ds-source-badge {
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.07);
    color: var(--ds-text-muted);
    white-space: nowrap;
  }

  .ds-star-active {
    color: #facc15;
  }

${bn}

  @media (max-width: 780px) {
    .ds-history-split {
      flex-direction: column;
    }
    .ds-history-list-pane {
      width: 100%;
      max-height: 40%;
      border-right: none;
      border-bottom: 1px solid var(--ds-border);
    }
  }
`;function ms({projectId:e,scopeMode:t,onScopeModeChange:o,selectedProjectFilter:n,onSelectedProjectFilterChange:r,projects:s}){return e?p("div",{className:"ds-segmented",role:"group","aria-label":"Project scope",children:[i("button",{type:"button",className:`ds-segmented-btn ${t==="project"?"active":""}`,"aria-pressed":t==="project",onClick:()=>o("project"),children:"This project"}),i("button",{type:"button",className:`ds-segmented-btn ${t==="all"?"active":""}`,"aria-pressed":t==="all",onClick:()=>o("all"),children:"All activity"})]}):s.length===0?null:p("select",{className:"ds-select",style:{width:"auto",minWidth:130},"aria-label":"Filter by project",value:n,onChange:d=>r(d.target.value),children:[i("option",{value:"",children:"All projects"}),s.map(d=>i("option",{value:d.id,children:d.name},d.id))]})}function fs({search:e,onSearchChange:t,typeFilter:o,onTypeFilterChange:n,sourceFilter:r,onSourceFilterChange:s,starredOnly:d,onStarredToggle:a,projectId:l,scopeMode:c,onScopeModeChange:u,selectedProjectFilter:m,onSelectedProjectFilterChange:f,effectiveProjectId:g,projects:v,total:h,onRequestClear:y}){let E=g?"Clear project history":"Clear all";return p("div",{className:"ds-history-toolbar",children:[p("div",{className:"ds-history-search-wrap",children:[i("input",{type:"search",className:"ds-history-search","aria-label":"Search history",placeholder:"Search dictations & refinements\u2026",value:e,onChange:w=>t(w.target.value)}),e?i("button",{type:"button",className:"ds-history-search-clear","aria-label":"Clear search",onClick:()=>t(""),children:"\xD7"}):null]}),i("div",{className:"ds-segmented",role:"group","aria-label":"Activity type filter",children:[{id:"all",label:"All"},{id:"dictation",label:"Dictations"},{id:"refinement",label:"Refinements"}].map(w=>i("button",{type:"button",className:`ds-segmented-btn ${o===w.id?"active":""}`,"aria-pressed":o===w.id,onClick:()=>n(w.id),children:w.label},w.id))}),p("select",{className:"ds-select",style:{width:"auto",minWidth:120},"aria-label":"Filter by source",value:r,onChange:w=>s(w.target.value),children:[i("option",{value:"all",children:"All sources"}),i("option",{value:"composer",children:"Composer"}),i("option",{value:"home",children:"Home"}),i("option",{value:"studio",children:"Draft Studio"})]}),i(ms,{projectId:l,scopeMode:c,onScopeModeChange:u,selectedProjectFilter:m,onSelectedProjectFilterChange:f,projects:v}),p("button",{type:"button",className:`ds-btn ${d?"ds-btn-primary":""}`,"aria-pressed":d,onClick:a,children:[i("span",{children:d?"\u2605":"\u2606"}),i("span",{children:"Starred"})]}),p("div",{style:{marginLeft:"auto",display:"flex",alignItems:"center",gap:8},children:[i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:h===1?"1 entry":`${h} entries`}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:h===0,onClick:y,children:E})]})]})}function gs({onOpenSettings:e}){return p("div",{className:"ds-history-banner",role:"status",children:[i("span",{children:"History recording is paused. New dictations and refinements will not be saved."}),i("button",{type:"button",className:"ds-btn",style:{padding:"3px 9px",fontSize:11},onClick:e,children:"Open Settings"})]})}function bs({heading:e,includeStarred:t,clearing:o,onIncludeStarredChange:n,onCancel:r,onConfirm:s}){return p("div",{className:"ds-history-confirm-bar",role:"alertdialog","aria-label":"Confirm clear history",children:[p("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[i("strong",{children:e}),p("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[i("input",{type:"checkbox",checked:t,onChange:d=>n(d.target.checked)}),i("span",{children:"Also delete starred entries"})]})]}),p("div",{style:{display:"flex",gap:6},children:[i("button",{type:"button",className:"ds-btn",disabled:o,onClick:r,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:o,onClick:s,children:o?"Clearing\u2026":"Confirm Clear"})]})]})}function vs({storageAvailable:e,error:t,loading:o,hasActiveFilters:n,onRetry:r,onResetFilters:s}){return e?t?i("div",{className:"ds-empty-state",children:p("div",{className:"ds-empty-card",role:"alert",children:[i("div",{style:{fontSize:14,fontWeight:600},children:"Could not load history"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:t}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Retry"})]})}):o?i("div",{className:"ds-empty-state",children:i("span",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Loading activity history\u2026"})}):i("div",{className:"ds-empty-state",children:p("div",{className:"ds-empty-card",children:[i("div",{style:{fontSize:14,fontWeight:600},children:n?"No matching history entries":"No activity recorded yet"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:n?"Try clearing your search or adjusting filters to see more entries.":"Dictate from any composer or Draft Studio \u2014 or refine text in Studio \u2014 and it will appear here automatically."}),n?i("button",{type:"button",className:"ds-btn",onClick:s,children:"Reset filters"}):null]})}):i("div",{className:"ds-empty-state",children:p("div",{className:"ds-empty-card",children:[i("div",{style:{fontSize:14,fontWeight:600},children:"History storage is unavailable"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Draft Studio needs host database storage to save and browse dictation history."})]})})}function hs({entry:e,isSelected:t,projectName:o,onSelect:n}){let r=(e.outputText||e.rawText).trim();return p("button",{type:"button",className:`ds-history-row ${t?"selected":""}`,"aria-current":t?"true":void 0,onClick:n,children:[p("div",{className:"ds-history-row-top",children:[p("div",{className:"ds-history-row-badges",children:[i("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:Mt(e)}),i("span",{className:"ds-source-badge",children:At[e.source]??e.source})]}),e.starred?i("span",{className:"ds-star-active","aria-label":"Starred",children:"\u2605"}):null]}),i("div",{className:"ds-history-snippet",children:r}),p("div",{className:"ds-history-row-meta",children:[i("span",{children:fo(e.createdAt)}),o?i("span",{children:o}):null]})]})}function ys({entries:e,selectedId:t,projectNameById:o,scopeMode:n,hasMore:r,loadingMore:s,onSelect:d,onLoadMore:a}){let l=N(()=>bo(e),[e]);return p("aside",{className:"ds-history-list-pane","aria-label":"Activity history list",children:[l.map(c=>p("div",{children:[i("div",{className:"ds-history-group-header",children:c.label}),c.entries.map(u=>{let m=n==="all"&&u.projectId?o.get(u.projectId)??u.projectId:null;return i(hs,{entry:u,isSelected:t===u.id,projectName:m,onSelect:()=>d(u.id)},u.id)})]},c.label)),r?i("div",{style:{padding:12,textAlign:"center"},children:i("button",{type:"button",className:"ds-btn",disabled:s,onClick:a,children:s?"Loading\u2026":"Load more"})}):null]})}function Ro({rpc:e,projectId:t,onLoadIntoStudio:o,onInsertIntoComposer:n,onOpenSettings:r,onStatusNotice:s}){let d=Ge(),a=Io({rpc:e,projectId:t,onStatusNotice:s}),l=a.selectedEntry?.id??null,[c,u]=b(null),[m,f]=b(null),g=x(null),[v,h]=b(!1),[y,E]=b(!1),w=l!==null&&c===l,C=l!==null&&m?.entryId===l?m.target:null;A(()=>()=>{g.current&&clearTimeout(g.current)},[]);let R=k=>{u(null),f(null),a.setSelectedId(k)},P=async(k,U)=>{let V=a.selectedEntry?.id??null;if(!await Te(k)){s?.("Failed to copy to clipboard.");return}V&&(f({entryId:V,target:U}),g.current&&clearTimeout(g.current),g.current=setTimeout(()=>f(Z=>Z?.entryId===V&&Z.target===U?null:Z),2e3)),s?.(U==="raw"?"Raw text copied to clipboard.":"Text copied to clipboard.")},M=async()=>{let k=y;h(!1),E(!1),await a.clearHistory(k)},T=!a.storageAvailable||!!a.error||a.loading||a.entries.length===0,B=a.selectedEntry?.projectId?a.projectNameById.get(a.selectedEntry.projectId)??a.selectedEntry.projectId:null,q=a.effectiveProjectId?t&&a.scopeMode==="project"?"Clear history for this project?":`Clear history for ${a.projectNameById.get(a.effectiveProjectId)??a.effectiveProjectId}?`:"Clear all activity history?";return p("div",{className:"ds-history-shell","data-testid":"ds-history-view",children:[i("style",{children:ps}),a.historyEnabled?null:i(gs,{onOpenSettings:r}),i(fs,{search:a.searchInput,onSearchChange:a.setSearchInput,typeFilter:a.typeFilter,onTypeFilterChange:a.setTypeFilter,sourceFilter:a.sourceFilter,onSourceFilterChange:a.setSourceFilter,starredOnly:a.starredOnly,onStarredToggle:()=>a.setStarredOnly(k=>!k),projectId:t,scopeMode:a.scopeMode,onScopeModeChange:a.setScopeMode,selectedProjectFilter:a.selectedProjectFilter,onSelectedProjectFilterChange:a.setSelectedProjectFilter,effectiveProjectId:a.effectiveProjectId,projects:a.projects,total:a.total,onRequestClear:()=>{E(!1),h(!0)}}),v?i(bs,{heading:q,includeStarred:y,clearing:a.clearing,onIncludeStarredChange:E,onCancel:()=>h(!1),onConfirm:()=>void M()}):null,T?i(vs,{storageAvailable:a.storageAvailable,error:a.error,loading:a.loading,hasActiveFilters:a.hasActiveFilters,onRetry:()=>void a.fetchEntries(),onResetFilters:a.resetFilters}):p("div",{className:"ds-history-split",children:[i(ys,{entries:a.entries,selectedId:a.selectedEntry?.id??null,projectNameById:a.projectNameById,scopeMode:a.scopeMode,hasMore:a.hasMore,loadingMore:a.loadingMore,onSelect:R,onLoadMore:()=>void a.fetchEntries({offset:a.entries.length,append:!0})}),a.selectedEntry?i(Eo,{entry:a.selectedEntry,projectName:B,showDiff:w,onToggleDiff:()=>u(k=>l!==null&&k!==l?l:null),onCopyText:(k,U)=>void P(k,U),onLoadIntoStudio:o,onInsertIntoComposer:n,onToggleStar:k=>void a.toggleStar(k),onDelete:k=>void a.deleteEntry(k),onOpenThread:typeof d?.toThread=="function"?k=>d.toThread(k):void 0,onStatusNotice:s,copiedTarget:C}):null]})]})}function xs(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Zm7 13 1.1 2.9L23 19l-2.9 1.1L19 23l-1.1-2.9L15 19l2.9-1.1L19 15Z"})})}function _t(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"})})}function Co(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2"})})}function Ss(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M19 11h-2a5 5 0 0 1-.82 2.75l1.46 1.46A6.96 6.96 0 0 0 19 11Zm-4 .17V5a3 3 0 0 0-5.88-.82L15 10.06v1.11ZM4.27 3 3 4.27l6 6V11a3 3 0 0 0 4.44 2.63l1.64 1.64A4.96 4.96 0 0 1 12 16a5 5 0 0 1-5-5H5a7 7 0 0 0 6 6.92V21h2v-3.08a6.9 6.9 0 0 0 3.44-1.3l3.29 3.29L21 18.64 4.27 3Z"})})}function Po({showProjectBadge:e}){return p(F,{children:[p("span",{className:"ds-header-title",children:[i("span",{className:"ds-header-title-mark","aria-hidden":"true",children:i(xs,{})}),i("span",{children:"Draft Studio"})]}),e?i("span",{className:"ds-badge ds-badge-project",children:"Project"}):null]})}function ws({settingsOpen:e,activeTab:t,onSelectTab:o}){let n=r=>!e&&t===r;return p("nav",{className:"ds-header-nav",role:"tablist","aria-label":"Draft Studio views",children:[i("button",{type:"button",role:"tab","aria-selected":n("studio"),className:`ds-header-tab ${n("studio")?"active":""}`,onClick:()=>o("studio"),children:"Studio"}),i("button",{type:"button",role:"tab","aria-selected":n("history"),className:`ds-header-tab ${n("history")?"active":""}`,onClick:()=>o("history"),children:"History"})]})}function Ao({projectId:e,settingsOpen:t,activeTab:o,headerActions:n,onSelectTab:r,onToggleSettings:s}){return p("header",{className:"ds-header",children:[p("div",{className:"ds-header-left",children:[i(Po,{showProjectBadge:!!e}),i("span",{className:"ds-header-divider","aria-hidden":"true"}),i(ws,{settingsOpen:t,activeTab:o,onSelectTab:r})]}),p("div",{className:"ds-header-actions",children:[i("button",{type:"button",className:"ds-btn ds-btn-ghost","aria-pressed":t,onClick:s,children:"Settings"}),n]})]})}function Mo({onCancel:e,onConfirm:t}){return p("div",{className:"ds-overwrite-banner",role:"alertdialog","aria-label":"Confirm overwrite studio draft",children:[i("span",{children:"Replace your current Studio draft with this history entry?"}),p("div",{className:"ds-overwrite-actions",children:[i("button",{type:"button",className:"ds-btn",onClick:e,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:t,children:"Replace Draft"})]})]})}function Do({pluginId:e,headerActions:t,reenablingProjectTab:o,reenableError:n,onReenable:r}){return p("div",{className:"ds-container",children:[i("style",{children:it}),p("header",{className:"ds-header",children:[i("div",{className:"ds-header-left",children:i(Po,{showProjectBadge:!0})}),t?i("div",{className:"ds-header-actions",children:t}):null]}),i("div",{className:"ds-empty-state","data-testid":"ds-project-hidden-notice",children:p("div",{className:"ds-empty-card",children:[i("div",{className:"ds-empty-icon",children:i(Ss,{})}),i("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is hidden in projects"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:"You disabled the project tab in Draft Studio plugin settings. Re-enable it anytime to use project-scoped drafts here."}),n?i("div",{role:"alert",style:{fontSize:11,color:"var(--ds-danger)"},children:n}):null,e?i("button",{type:"button",className:"ds-btn ds-btn-primary",disabled:o,onClick:r,children:o?"Enabling\u2026":"Enable Draft Studio in Projects"}):null]})})]})}function Es(e,t){return e==="system"?"Uses host Zana voice transcription without an API key.":e==="local-whisper"?"Transcribes on this device. Manage runtime and models in Settings.":t?`Using direct ${e==="openai"?"OpenAI Whisper":"Google Gemini"}.`:"Requires an API key in Zana Settings."}function ko(e,t,o,n){if(e.currentTarget.disabled||t.length===0)return;let r=null;if(e.key==="ArrowRight"||e.key==="ArrowDown"?r=(o+1)%t.length:e.key==="ArrowLeft"||e.key==="ArrowUp"?r=(o-1+t.length)%t.length:e.key==="Home"?r=0:e.key==="End"&&(r=t.length-1),r===null)return;e.preventDefault(),n(t[r].id),e.currentTarget.parentElement?.querySelectorAll('[role="radio"]')?.[r]?.focus()}function Ts({sttProvider:e,sttModel:t,sttKeyConfigured:o,visibleSttOptions:n,isCurrentSttAvailable:r,isStarting:s,isRecording:d,isTranscribing:a,recordingSeconds:l,audioLevel:c,onToggleDictation:u,onSttProviderChange:m,onSttModelChange:f}){let g=zn[e]??e,v=a?"Transcribing\u2026":s?"Starting\u2026":d?nn(l):g;return p("div",{className:"ds-ins-section",children:[p("div",{className:"ds-ins-label-row",children:[i("span",{className:"ds-ins-label",children:"Voice dictation"}),i("span",{className:"ds-ins-substatus",children:v})]}),p("div",{className:"ds-voice-card",children:[p("button",{type:"button",className:`ds-mic-trigger ${d?"live":""}`,onClick:u,disabled:a||s,"aria-label":a?"Transcribing audio":s?"Starting dictation":d?"Stop dictation":"Start dictation",title:a?"Transcribing...":s?"Starting...":d?"Stop dictation":`Dictate (${g})`,children:[a||s?i("span",{className:"ds-spin","aria-hidden":"true",children:"\u25CC"}):d?i(Co,{}):i(_t,{}),i("span",{children:a?"Transcribing\u2026":s?"Starting\u2026":d?"Stop dictation":"Start dictation"})]}),d?p("div",{className:"ds-recline","aria-live":"polite",children:[i("span",{children:nn(l)}),i("div",{className:"ds-meter-bar",children:i("div",{className:"ds-meter-fill",style:{width:`${Math.min(100,(c??.1)*100)}%`}})}),p("span",{children:["Listening \u2014 ",g]})]}):a?i("div",{className:"ds-transcribing-line","aria-live":"polite",children:p("span",{children:["Transcribing audio with ",g,"..."]})}):null,p("div",{className:"ds-field-group",children:[i("label",{htmlFor:"ds-stt-provider-select",className:"ds-field-label",children:"Speech Provider"}),p("select",{id:"ds-stt-provider-select",className:"ds-select","aria-label":"Speech-to-text provider",value:r?e:"",onChange:y=>m(y.target.value),disabled:s||d||a,children:[r?null:i("option",{value:"",disabled:!0,hidden:!0,children:`${g} (Not configured)`}),n.map(y=>i("option",{value:y.id,children:y.label},y.id))]})]}),fe(e)&&r?p("div",{className:"ds-field-group",children:[i("label",{htmlFor:"ds-stt-model-input",className:"ds-field-label",children:"Speech Model (Optional)"}),i("input",{id:"ds-stt-model-input",className:"ds-select","aria-label":"Speech-to-text model",placeholder:"Provider default",value:t,onChange:y=>f(y.target.value),disabled:s||d||a})]}):null,i("div",{className:"ds-popover-hint",children:Es(e,o)})]})]})}function Is({selectedPresetId:e,isRefining:t,onSelectPreset:o}){let n=ht.some(r=>r.id===e);return p("div",{className:"ds-ins-section",children:[i("span",{className:"ds-ins-label",id:"ds-transform-label",children:"Transform"}),i("div",{className:"ds-preset-list",role:"radiogroup","aria-labelledby":"ds-transform-label",children:ht.map((r,s)=>{let d=e===r.id;return p("button",{type:"button",role:"radio","aria-checked":d,tabIndex:d||!n&&s===0?0:-1,className:`ds-preset-card${d?" active":""}`,onClick:()=>o(r.id),onKeyDown:a=>ko(a,ht,s,o),disabled:t,children:[i("span",{className:"ds-preset-icon","aria-hidden":"true",children:r.icon}),p("span",{children:[i("div",{className:"ds-preset-title",children:r.title}),i("div",{className:"ds-preset-desc",children:r.desc})]})]},r.id)})})]})}function No({labelId:e,label:t,options:o,selectedId:n,disabled:r,onSelect:s}){let d=o.some(a=>a.id===n);return p("div",{className:"ds-ins-section",children:[i("span",{className:"ds-ins-label",id:e,children:t}),i("div",{className:"ds-tone-grid",role:"radiogroup","aria-labelledby":e,children:o.map((a,l)=>{let c=n===a.id;return i("button",{type:"button",role:"radio","aria-checked":c,tabIndex:c||!d&&l===0?0:-1,className:`ds-tone-chip${c?" active":""}`,onClick:()=>s(a.id),onKeyDown:u=>ko(u,o,l,s),disabled:r,title:a.desc,children:a.label},a.id)})})]})}function Rs({selectedPromptStyle:e,isRefining:t,onSelectPromptStyle:o}){return i(No,{labelId:"ds-prompt-style-label",label:"Prompt style",options:me,selectedId:e,disabled:t,onSelect:o})}function Cs({selectedPresetId:e,selectedToneId:t,selectedPromptStyle:o,targetLanguage:n,customPrompt:r,customPromptInputRef:s,isRefining:d,onSelectTone:a,onSelectPromptStyle:l,onTargetLanguageChange:c,onCustomPromptChange:u}){return e===I.improve?i(No,{labelId:"ds-tone-label",label:"Tone",options:pe,selectedId:t,disabled:d,onSelect:a}):e===I.prompt?i(Rs,{selectedPromptStyle:o,isRefining:d,onSelectPromptStyle:l}):e===I.translate?p("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-translate-lang-select",className:"ds-ins-label",children:"Target language"}),i("select",{id:"ds-translate-lang-select",className:"ds-select","aria-label":"Target language",value:n,onChange:m=>c(m.target.value),disabled:d,children:qt.map(m=>i("option",{value:m.code,children:m.label},m.code))})]}):e===I.custom?p("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-custom-prompt-input",className:"ds-ins-label",children:"Instructions"}),i("textarea",{id:"ds-custom-prompt-input",ref:s,rows:3,className:"ds-custom-prompt-input","aria-label":"Custom instructions",placeholder:"Describe how to transform this draft...",value:r,onChange:m=>u(m.target.value),disabled:d})]}):null}function Ps({providerOptions:e,selectedGroupedModelValue:t,hasAnyModels:o,isRefining:n,isLoadingModels:r,lastUsedModel:s,autoCleanupEnabled:d,activeModelSummary:a,onModelChange:l,onRefreshModels:c,onToggleAutoCleanup:u}){return p("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-model-select",className:"ds-ins-label",children:"Model"}),i(ze,{id:"ds-model-select",ariaLabel:"Refinement model",value:t,providerOptions:e,emptyOptionLabel:"No models available",disabled:n||!o,isLoading:r,refreshDisabled:r||n,refreshAriaLabel:"Refresh models",refreshTitleLoading:"Refreshing models...",refreshTitleIdle:"Refresh models",rowTitle:s?`Last refined: ${s}`:void 0,onChange:l,onRefresh:c}),p("label",{className:"ds-autoclean-toggle",children:[i("input",{type:"checkbox","aria-label":"Auto-cleanup mic dictations",checked:d,onChange:m=>u(m.target.checked)}),i("span",{children:d&&a?`Auto-cleanup mic dictations (${a})`:"Auto-cleanup mic dictations"})]})]})}function Lo(e){let t=e.selectedPresetId===I.translate?"Translate draft into the selected language":e.selectedPresetId===I.prompt?"Turn draft into a ready-to-use AI prompt (Ctrl+Enter)":"Transform draft (Ctrl+Enter)";return p("aside",{className:"ds-inspector","aria-label":"Studio Controls",children:[p("div",{className:"ds-inspector-scroll",children:[i(Ts,{sttProvider:e.sttProvider,sttModel:e.sttModel,sttKeyConfigured:e.sttKeyConfigured,visibleSttOptions:e.visibleSttOptions,isCurrentSttAvailable:e.isCurrentSttAvailable,isStarting:e.isStarting,isRecording:e.isRecording,isTranscribing:e.isTranscribing,recordingSeconds:e.recordingSeconds,audioLevel:e.audioLevel,onToggleDictation:e.onToggleDictation,onSttProviderChange:e.onSttProviderChange,onSttModelChange:e.onSttModelChange}),i(Is,{selectedPresetId:e.selectedPresetId,isRefining:e.isRefining,onSelectPreset:e.onSelectPreset}),i(Cs,{selectedPresetId:e.selectedPresetId,selectedToneId:e.selectedToneId,selectedPromptStyle:e.selectedPromptStyle,targetLanguage:e.targetLanguage,customPrompt:e.customPrompt,customPromptInputRef:e.customPromptInputRef,isRefining:e.isRefining,onSelectTone:e.onSelectTone,onSelectPromptStyle:e.onSelectPromptStyle,onTargetLanguageChange:e.onTargetLanguageChange,onCustomPromptChange:e.onCustomPromptChange}),i(Ps,{providerOptions:e.providerOptions,selectedGroupedModelValue:e.selectedGroupedModelValue,hasAnyModels:e.hasAnyModels,isRefining:e.isRefining,isLoadingModels:e.isLoadingModels,lastUsedModel:e.lastUsedModel,autoCleanupEnabled:e.autoCleanupEnabled,activeModelSummary:e.activeModelSummary,onModelChange:e.onModelChange,onRefreshModels:e.onRefreshModels,onToggleAutoCleanup:e.onToggleAutoCleanup})]}),p("div",{className:"ds-inspector-foot",children:[p("button",{type:"button",className:`ds-btn ds-btn-primary ds-run-btn${e.isRefining?" is-loading":""}`,onClick:e.onRefine,disabled:!e.canRefine,"aria-busy":e.isRefining||void 0,title:t,children:[e.isRefining?i("span",{className:"ds-run-spinner","aria-hidden":"true"}):null,i("span",{children:Xt(e.selectedPresetId,e.isRefining)}),e.isRefining?null:i("kbd",{className:"ds-kbd",children:"Ctrl \u21B5"})]}),i("button",{type:"button",className:"ds-btn ds-btn-insert",onClick:e.onInsertIntoComposer,disabled:!e.hasInputOrOutput,title:"Append current text directly into Zana Composer",children:e.hasOutput?"Insert result into composer":"Insert draft into composer"})]})]})}function _o({dictationError:e,showMissingKeyBanner:t,modelErrorMessage:o,sttProvider:n,onSwitchToSystemStt:r}){return!e&&!t&&!o?null:p("div",{className:"ds-banner-stack",children:[e?p("div",{className:"ds-banner ds-banner-error",role:"alert",children:[i("span",{children:e}),fe(n)?i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Switch to System (Zana Voice)"}):null]}):null,t?p("div",{className:"ds-banner ds-banner-warn",role:"status",children:[p("span",{children:["API key required for direct ",n==="openai"?"OpenAI Whisper":"Google Gemini"," speech-to-text. Add it in Zana Settings or switch to Zana Voice."]}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Switch to System (Zana Voice)"})]}):null,o?i("div",{className:"ds-banner ds-banner-warn",role:"status",children:i("span",{children:o})}):null]})}function vn({insertNotice:e,statusNotice:t,idleText:o="Ready",className:n="ds-panel-foot"}){return p("footer",{className:n,children:[i("span",{className:"ds-foot-status",children:e?i("span",{className:"ds-notice-success",role:"status",children:e}):t?i("span",{className:"ds-notice",role:"status",children:t}):o}),i("span",{className:"ds-foot-hint",children:"Right-click selection to copy"})]})}function Oo({inputText:e,isCopiedInput:t,textareaRef:o,onChange:n,onPaste:r,onCopy:s,onClear:d,onContextMenu:a}){let l=N(()=>tn(e),[e]);return p("section",{className:"ds-panel ds-panel-draft","aria-labelledby":"ds-draft-heading",children:[p("div",{className:"ds-panel-head",children:[p("div",{className:"ds-panel-title-group",children:[i("span",{className:"ds-panel-dot","aria-hidden":"true"}),i("h2",{id:"ds-draft-heading",className:"ds-pane-title",children:"Draft"}),i("span",{className:"ds-word-pill",children:l})]}),p("div",{className:"ds-pane-actions",children:[i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:r,title:"Paste from clipboard into draft","aria-label":"Paste into input draft",children:"Paste"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Copy draft","aria-label":"Copy raw input",children:t?"Copied":"Copy"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Clear draft","aria-label":"Clear draft",children:"Clear"})]})]}),i("textarea",{ref:o,className:"ds-textarea ds-draft-textarea",placeholder:"Type, paste, or dictate from the panel on the right...",value:e,onChange:c=>n(c.target.value),onContextMenu:a,"aria-label":"Raw Input Text"})]})}function As({diffTokens:e,onContextMenu:t}){return i("div",{className:"ds-output-view","aria-label":"Refined output diff",onContextMenu:t,children:e.map((o,n)=>i("span",{className:o.type==="added"?"ds-diff-added":o.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:o.text},n))})}function Ms({outputText:e,wordCount:t,showDiff:o,isCopiedOutput:n,onSetShowDiff:r,onReplaceInput:s,onCopy:d,onClear:a}){return p("div",{className:"ds-panel-head",children:[p("div",{className:"ds-panel-title-group",children:[i("span",{className:"ds-panel-dot","aria-hidden":"true"}),i("h2",{id:"ds-result-heading",className:"ds-pane-title",children:"Result"}),i("span",{className:"ds-word-pill",children:t})]}),p("div",{className:"ds-pane-actions",children:[p("span",{className:"ds-seg",role:"group","aria-label":"Result view",children:[i("button",{type:"button","aria-pressed":!o,onClick:()=>r(!1),children:"Clean"}),i("button",{type:"button","aria-pressed":o,disabled:!e,onClick:()=>r(!0),children:"Changes"})]}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Move result into draft for another pass",children:"Use as draft"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Copy result","aria-label":"Copy refined output",children:n?"Copied":"Copy"}),e?i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:a,title:"Clear result","aria-label":"Clear result",children:"Clear"}):null]})]})}function Ds({outputText:e,showDiff:t,diffTokens:o,onChange:n,onContextMenu:r}){return t&&e?i(As,{diffTokens:o,onContextMenu:r}):i("textarea",{className:"ds-textarea ds-result-textarea",placeholder:"Your improved, structured, translated text or AI prompt will appear here...",value:e,onChange:s=>n(s.target.value),onContextMenu:r,"aria-label":"Refined output"})}function Ho(e){let t=N(()=>tn(e.outputText),[e.outputText]);return p("section",{className:"ds-panel ds-panel-result","aria-labelledby":"ds-result-heading",children:[i(Ms,{outputText:e.outputText,wordCount:t,showDiff:e.showDiff,isCopiedOutput:e.isCopiedOutput,onSetShowDiff:e.onSetShowDiff,onReplaceInput:e.onReplaceInput,onCopy:e.onCopy,onClear:e.onClear}),i(Ds,{outputText:e.outputText,showDiff:e.showDiff,diffTokens:e.diffTokens,onChange:e.onChange,onContextMenu:e.onContextMenu}),i(vn,{insertNotice:e.insertNotice,statusNotice:e.statusNotice,idleText:e.lastUsedModel?`Last refined \xB7 ${e.lastUsedModel}`:"Ready"})]})}var ks=500,Ns=5e3;function hn(e){return e>=1e3**3?`${(e/1e3**3).toFixed(1)} GB`:`${Math.round(e/1e3**2)} MB`}function yn(e){return e==="metal"?"Metal GPU":e==="vulkan"?"Vulkan GPU":"CPU"}function Ls(e){let t=e.find(o=>o!=="cpu");return t==="vulkan"?"Use Vulkan GPU acceleration when supported. Falls back to CPU automatically when CPU is installed, or switch to CPU anytime.":t==="metal"?"Use Apple Metal GPU acceleration when supported, or switch to CPU.":"Choose which hardware backend Local Whisper uses for transcription."}function _s(e){return e.runtime.status==="installing"||e.server.state==="starting"||e.models.some(t=>t.status==="downloading")}function Os(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function Hs(e){let[t,o]=b(null),[n,r]=b(null),[s,d]=b(null),a=x(!0),l=S(f=>{if(a.current){if(!Os(f)){r("Local Whisper returned an unexpected response.");return}f.state&&o(f.state),r(f.ok?null:f.message)}},[]),c=S(()=>e.call(te.state).then(l,()=>a.current&&r("Could not load Local Whisper status.")),[e,l]),u=S(async(f,g,v)=>{d(f);try{l(await e.call(g,v))}catch{a.current&&r("Local Whisper request failed. Try again.")}finally{a.current&&d(null)}},[e,l]);A(()=>(a.current=!0,c(),()=>{a.current=!1}),[c]);let m=t?_s(t):!1;return A(()=>{let f=setInterval(()=>void c(),m?ks:Ns);return()=>clearInterval(f)},[m,c]),{state:t,error:n,pending:s,run:u}}function xn({tone:e}){return i("span",{"aria-hidden":"true",style:{width:9,height:9,borderRadius:"50%",marginTop:4,flex:"none",background:{ok:"var(--ds-success)",warn:"var(--ds-warn)",err:"var(--ds-danger)",busy:"var(--ds-accent)",idle:"var(--ds-text-muted)"}[e]}})}function jo({value:e,label:t}){let o=Math.round(e*100);return i("div",{role:"progressbar","aria-label":t,"aria-valuenow":o,"aria-valuemin":0,"aria-valuemax":100,style:{height:5,minWidth:80,background:"var(--ds-bg-hover)",borderRadius:3,overflow:"hidden"},children:i("div",{style:{width:`${o}%`,height:"100%",background:"var(--ds-accent)"}})})}var st={display:"flex",gap:10,alignItems:"flex-start",padding:"10px 12px",borderRadius:6,border:"1px solid var(--ds-border)"},be={color:"var(--ds-text-muted)",fontSize:11};function js(e){let{runtime:t,server:o,activeModelId:n}=e,r=t.accelerator?` \xB7 ${yn(t.accelerator)}`:"";if(t.status==="not-installed"){let s=t.requirements.length>0?`requires ${t.requirements.join(", ")}`:"no extra components";return{tone:"idle",title:"Runtime not installed",detail:`whisper.cpp ${t.version}${r} \xB7 ${s}`,action:{label:"Install runtime",method:te.installRuntime,primary:!0}}}return t.status==="installing"?{tone:"busy",title:`Installing runtime\u2026 ${Math.round((t.progress??0)*100)}%`,detail:"Verifying the download as it arrives.",action:{label:"Cancel",method:te.cancelRuntimeInstall}}:o.state==="running"?{tone:"ok",title:"Running",detail:`Model ${o.modelId}${r} \xB7 on this device (127.0.0.1) \xB7 managed by Draft Studio`,action:{label:"Stop",method:te.stop}}:o.state==="starting"?{tone:"busy",title:"Starting\u2026",detail:`Loading model ${o.modelId}.`}:o.state==="crashed"?{tone:"err",title:"Stopped unexpectedly",detail:`Exit code ${o.exitCode??"unknown"}. Logs contain no audio or transcripts.`,action:{label:"Restart",method:te.start,primary:!0}}:n?{tone:"warn",title:"Stopped",detail:`Starts automatically when you dictate.${r}`,action:{label:"Start",method:te.start}}:{tone:"warn",title:"Runtime installed",detail:`Download a model below and choose Use to start.${r}`}}function Fs({model:e,state:t,pending:o,onRun:n}){let r=t.activeModelId===e.id,s=t.runtime.status==="installed"&&!r,d=u=>`${u}:${e.id}`,a={modelId:e.id},l=null,c;return e.status==="downloading"?(l=p(F,{children:[i(jo,{value:e.progress??0,label:`Downloading ${e.label}`}),p("span",{style:be,children:[Math.round((e.progress??0)*100),"% of ",hn(e.sizeBytes)]})]}),c=i("button",{type:"button",className:"ds-btn",onClick:()=>n(d("cancel"),te.cancelModelDownload,a),children:"Cancel"})):e.status==="available"?c=p("button",{type:"button",className:"ds-btn",disabled:o===d("download"),onClick:()=>n(d("download"),te.downloadModel,a),children:["Download ",hn(e.sizeBytes)]}):(l=r?i("span",{className:"ds-tag",children:"Active"}):o===d("use")?i("span",{className:"ds-tag",children:"Loading\u2026"}):i("span",{className:"ds-tag",children:"Installed"}),c=p(F,{children:[s&&i("button",{type:"button",className:"ds-btn",disabled:o!==null,onClick:()=>n(d("use"),te.selectModel,a),children:"Use"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:r||o!==null,title:r?"Choose another model before removing this one":void 0,"aria-label":`Remove ${e.label}`,onClick:()=>n(d("remove"),te.removeModel,a),children:"Remove"})]})),p("tr",{style:r?{background:"color-mix(in srgb, var(--ds-accent) 10%, transparent)"}:void 0,children:[p("td",{style:{padding:"8px 6px"},children:[i("strong",{children:e.label})," ",e.recommended&&i("span",{className:"ds-tag",children:"Recommended"})]}),p("td",{style:{padding:"8px 6px",...be},children:[hn(e.sizeBytes)," disk",e.memoryEstimate?p(F,{children:[i("br",{}),e.memoryEstimate," RAM"]}):null]}),i("td",{style:{padding:"8px 6px"},children:i("div",{style:{display:"flex",flexDirection:"column",gap:4},children:l})}),i("td",{style:{padding:"8px 6px",textAlign:"right",whiteSpace:"nowrap"},children:i("div",{style:{display:"inline-flex",gap:6},children:c})})]})}function Us(e,t,o){let n=e==="local-whisper",r=!ue({llmProvider:t,cleanupEnabled:o});return n&&r?{offline:!0,text:"Audio and text stay on this device."}:n?{offline:!1,text:"Audio stays on this device. Cleanup sends the transcript to your selected cleanup model."}:{offline:!1,text:"Audio leaves this device for transcription."}}function Fo({rpc:e,sttProvider:t,llmProvider:o,cleanupEnabled:n,onApplyPreset:r,onReadyChange:s}){let{state:d,error:a,pending:l,run:c}=Hs(e),u=!!(d?.platform.supported&&d.runtime.status==="installed"&&d.activeModelId!==null),m=x(null),f=x(s);f.current=s,A(()=>{d&&(m.current!==null&&m.current!==u&&f.current?.(u),m.current=u)},[d,u]);let g=d?.runtime.availableAccelerators??[],v=l!==null||d?.runtime.status==="installing"||d?.server.state==="starting";return p("section",{className:"ds-pane",style:{flex:"none"},"aria-labelledby":"ds-lw-title",children:[i(Vs,{state:d,ready:u}),p("div",{style:{display:"flex",flexDirection:"column",gap:14,padding:14},children:[i("p",{style:{...be,margin:0},children:"Transcribe on this device. Audio is never sent anywhere when Local Whisper is the speech provider."}),(a||d?.lastError)&&i("div",{role:"alert",style:{...st,borderColor:"var(--ds-danger)",color:"var(--ds-danger)",fontSize:12},children:a??d?.lastError?.message}),d&&!d.platform.supported&&p("div",{style:st,children:[i(xn,{tone:"err"}),p("div",{children:[i("strong",{children:"Not available on this computer"}),i("div",{style:be,children:d.platform.message})]})]}),d?.platform.supported&&i(Gs,{state:d,pending:l,onRun:c}),d?.platform.supported&&g.length>1&&i(zs,{accelerator:d.runtime.accelerator,availableAccelerators:g,disabled:v,onSelect:h=>c(`accel:${h}`,te.setAccelerator,{accelerator:h})}),d?.platform.supported&&i(Bs,{state:d,pending:l,onRun:c}),i($s,{sttProvider:t,llmProvider:o,cleanupEnabled:n,onApplyPreset:r})]})]})}function Vs({state:e,ready:t}){return p("div",{className:"ds-pane-header",children:[i("h2",{id:"ds-lw-title",className:"ds-pane-title",style:{margin:0},children:"Local Whisper"}),p("div",{style:{display:"inline-flex",gap:6,alignItems:"center"},children:[e?.platform.supported&&e.runtime.accelerator&&i("span",{className:"ds-tag",children:yn(e.runtime.accelerator)}),i("span",{className:"ds-tag",children:e?e.platform.supported?t?"Ready":"Not set up":"Unavailable":"Loading\u2026"})]})]})}function zs({accelerator:e,availableAccelerators:t,disabled:o,onSelect:n}){return p("div",{style:{...st,alignItems:"center"},children:[p("div",{style:{flex:1,minWidth:0},children:[i("strong",{children:"Hardware acceleration"}),i("div",{style:be,children:Ls(t)})]}),i("div",{style:{display:"inline-flex",gap:6},children:t.map(r=>{let s=e===r;return i("button",{type:"button",className:s?"ds-btn ds-btn-primary":"ds-btn","aria-pressed":s,disabled:s||o,onClick:()=>n(r),children:yn(r)},r)})})]})}function Bs({state:e,pending:t,onRun:o}){return p("div",{children:[p("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"baseline"},children:[i("span",{className:"ds-field-label",children:"Models \xB7 multilingual"}),i("span",{style:be,children:"Stored in this computer's app data"})]}),p("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:12},children:[i("thead",{children:i("tr",{children:["Model","Size","Status",""].map(n=>i("th",{style:{textAlign:"left",...be,fontWeight:600,padding:"4px 6px"},children:n},n))})}),i("tbody",{children:e.models.map(n=>i(Fs,{model:n,state:e,pending:t,onRun:o},n.id))})]})]})}function $s({sttProvider:e,llmProvider:t,cleanupEnabled:o,onApplyPreset:n}){let r=Us(e,t,o);return p("div",{style:st,children:[i(xn,{tone:r.offline?"ok":"warn"}),p("div",{style:{flex:1},children:[i("strong",{children:r.offline?"Fully offline":"Not fully offline"}),i("div",{style:be,children:r.text})]}),!r.offline&&i("button",{type:"button",className:"ds-btn",onClick:()=>n({sttProvider:"local-whisper",cleanupEnabled:"false"}),children:"Use offline preset"})]})}function Gs({state:e,pending:t,onRun:o}){let n=js(e);return p("div",{style:st,"aria-live":"polite",children:[i(xn,{tone:n.tone}),p("div",{style:{flex:1,minWidth:0},children:[i("strong",{children:n.title}),i("div",{style:be,children:n.detail}),e.runtime.status==="installing"&&i("div",{style:{marginTop:6},children:i(jo,{value:e.runtime.progress??0,label:"Installing runtime"})})]}),p("div",{style:{display:"inline-flex",gap:6},children:[e.runtime.status==="installed"&&e.runtime.updateAvailable&&i("button",{type:"button",className:"ds-btn",disabled:t!==null,onClick:()=>o("runtime",te.installRuntime),children:"Update runtime"}),n.action&&i("button",{type:"button",className:n.action.primary?"ds-btn ds-btn-primary":"ds-btn",disabled:t==="runtime",onClick:()=>o("runtime",n.action.method),children:n.action.label})]})]})}function Ws({statusMessage:e}){return p("div",{className:"ds-vis-header",children:[p("div",{children:[i("h3",{id:"ds-visibility-heading",className:"ds-vis-title",children:"Where Draft Studio Appears"}),i("p",{className:"ds-vis-subtitle",children:"Control whether Draft Studio appears inside Projects and in chat composers."})]}),i("div",{className:"ds-vis-status-slot",children:e?i("span",{role:"status",className:"ds-vis-status",children:e}):null})]})}function Uo({labelId:e,title:t,helpText:o,checked:n,disabled:r,onToggle:s}){return p("div",{className:"ds-toggle-card",children:[p("div",{className:"ds-toggle-copy",children:[i("span",{id:e,className:"ds-toggle-title",children:t}),i("small",{className:"ds-vis-help",children:o})]}),i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":n,"aria-labelledby":e,disabled:r,onClick:s})]})}function Ot(e){se();let t=We(),[o,n]=b(!1),[r,s]=b(null),[d,a]=b(null),l=async c=>{n(!0),a(null),s("Saving\u2026");try{await Et(Be,c),s("Saved")}catch(u){s(null),a(u instanceof Error?u.message:"Could not update visibility settings.")}finally{n(!1)}};return p("section",{className:"ds-vis-section","aria-labelledby":"ds-visibility-heading",children:[i(Ws,{statusMessage:r}),d?i("div",{role:"alert",className:"ds-vis-error",children:d}):null,p("div",{className:"ds-vis-controls",children:[i(Uo,{labelId:"ds-vis-projects-label",title:"Draft Studio tab in projects",helpText:"Display a dedicated Draft Studio tab inside each project with project-scoped drafts.",checked:t.showInProjects,disabled:o,onToggle:()=>void l({showInProjects:!t.showInProjects})}),i(Uo,{labelId:"ds-vis-mic-label",title:"Composer mic button",helpText:"Show the voice dictation mic button inside chat composers.",checked:t.composerMicEnabled,disabled:o,onToggle:()=>void l({composerMicEnabled:!t.composerMicEnabled})})]}),p("p",{className:"ds-vis-note",children:["Tip: You can hide or reorder the global ",i("strong",{children:"Draft Studio"})," item in Zana\u2019s left sidebar using Zana\u2019s sidebar customize menu."]})]})}function Sn(e){if(typeof e!="string")return[];let t=new Set,o=/[,\n]/;for(let n of e.split(o)){let r=n.trim().slice(0,80);if(r&&t.add(r),t.size>=200)break}return[...t]}function Vo(e,t){let o=Sn(t);if(o.length===0)return[...e];let n=new Set(e),r=[...e];for(let s of o){if(r.length>=200)break;n.has(s)||(n.add(s),r.push(s))}return r}function wn(e){return e.join(`
`)}var zo=[100,500,2e3,0],Bo=[30,90,365,0];function Ys(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function $o(e,t,o){let n=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;if(!Number.isFinite(n)||n<0)return t;let r=Math.round(n);return Math.min(o,r)}function Ks(e){return $o(e,500,5e4)}function qs(e){return $o(e,90,3650)}function Go(e){let t=e??{};return{historyEnabled:Ys(t.historyEnabled),historyMaxEntries:Ks(t.historyMaxEntries),historyMaxDays:qs(t.historyMaxDays)}}function Yo(){if(!(typeof navigator>"u"))return navigator.mediaDevices}function Zs(e){return e.replace(/^default\s*[-–:]\s*/i,"").trim()}function Ko(e){let t=e instanceof Error?e.name:"";return t==="NotAllowedError"||t==="SecurityError"}function Wo(e){let t=e.filter(a=>a.kind==="audioinput"),o=t.some(a=>!!a.label?.trim()),n=null,r=[],s=new Set,d=1;for(let a of t){let l=a.label?.trim()??"";if(a.deviceId===G){l&&(n=Zs(l)||l);continue}!a.deviceId||s.has(a.deviceId)||(s.add(a.deviceId),r.push({deviceId:a.deviceId,label:l||`Microphone ${d}`,isDefault:!1}),d++)}return{devices:r,defaultDeviceLabel:n,labelsAvailable:o}}async function Xs(e){if(!e.getUserMedia||!e.enumerateDevices)return{ok:!1,permissionDenied:!1};try{return(await e.getUserMedia({audio:!0})).getTracks().forEach(o=>o.stop()),{ok:!0,rawDevices:await e.enumerateDevices()}}catch(t){return Ko(t)?{ok:!1,permissionDenied:!0}:(console.warn("Draft Studio failed to refresh audio input devices",t),{ok:!1,permissionDenied:!1})}}async function qo(e={}){let t=e.mediaDevices??Yo();if(!t?.enumerateDevices)return{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:!1,supported:!1,error:null};let o;try{o=await t.enumerateDevices()}catch(s){return console.warn("Draft Studio failed to enumerate audio input devices",s),{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:Ko(s),supported:!0,error:"Could not list microphones. Using System default."}}let n=Wo(o),r=!1;if(e.requestPermissionIfUnlabeled&&!n.labelsAvailable){let s=await Xs(t);s.ok?n=Wo(s.rawDevices):r=s.permissionDenied}return{...n,permissionDenied:r,supported:!0,error:null}}function Zo(e,t=Yo()){if(!t?.addEventListener||!t?.removeEventListener)return()=>{};let o=()=>e();return t.addEventListener("devicechange",o),()=>t.removeEventListener?.("devicechange",o)}function Xo(){let[e,t]=b([]),[o,n]=b(null),[r,s]=b(!0),[d,a]=b(!1),[l,c]=b(null),[u,m]=b(!1),f=x(!0),g=x(0),v=S(async(h=!1)=>{let y=++g.current;f.current&&m(!0);try{let E=await qo({requestPermissionIfUnlabeled:h});if(!f.current||g.current!==y)return;t(E.devices),n(E.defaultDeviceLabel),s(E.labelsAvailable),a(E.permissionDenied),c(E.error)}catch(E){if(console.warn("Draft Studio audio device lookup failed",E),!f.current||g.current!==y)return;t([]),c("Could not list microphones. Using System default.")}finally{f.current&&g.current===y&&m(!1)}},[]);return A(()=>{f.current=!0,v(!1);let h=Zo(()=>{v(!1)});return()=>{f.current=!1,g.current++,h()}},[v]),{devices:e,defaultDeviceLabel:o,labelsAvailable:r,permissionDenied:d,error:l,isRefreshing:u,refresh:v}}var or={"Voice & transcription":[{key:"sttProvider",label:"Speech-to-text provider",options:["system","google-gemini","openai","local-whisper"],help:"Only configured speech providers are shown. Add API keys in Zana\u2019s Draft Studio plugin settings or set up Local Whisper below."},{key:"inputLanguage",label:"Input language",options:bt.map(e=>e.code),help:"Spoken language for transcription, or Detect automatically."},{key:"dictionary",label:"Personal dictionary",help:"Add specific names, acronyms, or technical terms to guarantee accurate spelling."}],"Draft Studio":[{key:"tone",label:"Cleanup tone",options:[...Fe],help:"Fixes grammar and clarity in the original language without extending text length."},{key:"customPrompt",label:"Custom cleanup instructions",multiline:!0}],Connections:[]},Ke={sttProvider:"system",inputLanguage:"auto",cleanupEnabled:String(!0),llmProvider:"assistant",llmModel:"assistant",tone:"standard"},Jo={...Object.fromEntries(bt.map(e=>[e.code,e.label])),...vt,system:"Zana voice",none:"Off",assistant:"Zana assistant",openai:"OpenAI",anthropic:"Anthropic",google:"Google AI","google-gemini":"Google Gemini","local-whisper":"Local Whisper (on this device)"};function Qo(e){if(!e||typeof e!="object")return{};let t={};for(let[o,n]of Object.entries(e))typeof n=="string"?t[o]=n:(typeof n=="boolean"||typeof n=="number")&&(t[o]=String(n));return t}function oa(e,t,o){return e.error?{warn:!0,text:e.error}:e.permissionDenied?{warn:!0,text:"Microphone permission denied. Allow microphone access in system settings to see device names."}:t.micDeviceId!==G&&!o?{warn:!0,text:"Selected microphone is currently disconnected. Recording will fall back to System default until reconnected."}:!e.labelsAvailable&&e.devices.length>0?{warn:!1,text:"Device names are hidden until microphone access is granted. Click Refresh to detect names."}:t.micDeviceId===G?{warn:!1,text:"Uses your OS default input device. Saved selection applies to Draft Studio and Composer dictation."}:{warn:!1,text:`Using ${o?.label??(t.micLabel||t.micDeviceId)}. Saved until you choose another mic.`}}function ra({prefs:e,audio:t,onSelect:o}){let n=t.devices.find(l=>l.deviceId===e.micDeviceId),r=e.micDeviceId!==G&&!n,s=oa(t,e,n),d=t.defaultDeviceLabel?`System default (${t.defaultDeviceLabel})`:"System default",a=l=>{if(l===G){o(G,"");return}let c=t.devices.find(u=>u.deviceId===l);o(l,c?.label??e.micLabel)};return p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-mic-select",className:"ds-settings-row-label",children:"Input microphone"}),p("div",{className:"ds-audio-status",role:t.error?"alert":void 0,children:[i("span",{className:`ds-audio-dot ${s.warn?"warn":""}`,"aria-hidden":"true"}),i("span",{children:s.text})]})]}),i("div",{className:"ds-settings-row-control",children:p("div",{className:"ds-mic-row",children:[p("select",{id:"ds-mic-select","aria-label":"Input microphone",className:"ds-select",value:e.micDeviceId,onChange:l=>a(l.target.value),children:[i("option",{value:G,children:d}),t.devices.map(l=>i("option",{value:l.deviceId,children:l.label},l.deviceId)),r&&i("option",{value:e.micDeviceId,children:`${e.micLabel||e.micDeviceId} (Disconnected)`})]}),i("button",{type:"button",className:"ds-btn",onClick:()=>void t.refresh(!0),disabled:t.isRefreshing,"aria-label":"Refresh microphones",title:"Refresh connected audio input devices",children:t.isRefreshing?"Refreshing\u2026":"\u21BB Refresh"})]})})]})}function ia({prefs:e,onToggle:t,onVolumeChange:o}){let n=()=>{e.soundCuesEnabled&&W("start",{enabled:!0,volume:e.soundCuesVolume})};return p(F,{children:[p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("span",{id:"ds-sound-cues-label",className:"ds-settings-row-label",children:"Sound cues & chimes"}),i("small",{className:"ds-settings-row-help",children:"Play a subtle chime when dictation starts, finishes, or encounters an error."})]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e.soundCuesEnabled,"aria-labelledby":"ds-sound-cues-label",onClick:t})})]}),p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-chime-volume",className:"ds-settings-row-label",children:"Chime volume"}),i("small",{className:"ds-settings-row-help",children:"Adjust playback volume for start, stop, and error cues."})]}),i("div",{className:`ds-settings-row-control ${e.soundCuesEnabled?"":"disabled"}`,children:p("div",{className:"ds-volume-controls",children:[i("input",{id:"ds-chime-volume",type:"range",className:"ds-volume-slider","aria-label":"Chime volume",min:0,max:100,step:5,value:e.soundCuesVolume,disabled:!e.soundCuesEnabled,onChange:r=>o(Number(r.target.value)),onPointerUp:n,onKeyUp:r=>{["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(r.key)&&n()}}),p("span",{className:"ds-volume-pct",children:[e.soundCuesVolume,"%"]}),i("button",{type:"button",className:"ds-btn",disabled:!e.soundCuesEnabled,onClick:n,children:"Test chime"})]})})]})]})}function sa({values:e,onSave:t}){let o=N(()=>we(e),[e]),n=Xo();return p("section",{id:"ds-sec-audio",className:"ds-settings-section","aria-labelledby":"ds-audio-feedback-title",children:[p("div",{className:"ds-settings-section-head",children:[i("h2",{id:"ds-audio-feedback-title",className:"ds-settings-section-title",children:"Audio & Feedback"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>t({micDeviceId:G,micLabel:"",soundCuesEnabled:String(!0),soundCuesVolume:String(75)}),children:"Reset"})]}),i(ra,{prefs:o,audio:n,onSelect:(d,a)=>t({micDeviceId:d,micLabel:a})}),i(ia,{prefs:o,onToggle:()=>{let d=!o.soundCuesEnabled;t({soundCuesEnabled:String(d)}),d&&W("start",{enabled:!0,volume:o.soundCuesVolume})},onVolumeChange:d=>t({soundCuesVolume:String(d)})})]})}function aa(e){return e===0?"Unlimited":`${e.toLocaleString()} entries`}function da(e){return e===0?"Forever":e===365?"1 year":`${e} days`}function er(e,t){return e.includes(t)?[...e]:[...e,t]}function la({enabled:e,onToggle:t}){return p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("span",{id:"ds-history-enabled-label",className:"ds-settings-row-label",children:"Save activity history"}),i("small",{className:"ds-settings-row-help",children:"Store text and metadata from dictations and Draft Studio refinements locally. Audio recordings are never saved."})]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e,"aria-labelledby":"ds-history-enabled-label",onClick:t})})]})}function ca({prefs:e,onSave:t}){let o=N(()=>er(zo,e.historyMaxEntries),[e.historyMaxEntries]),n=N(()=>er(Bo,e.historyMaxDays),[e.historyMaxDays]);return p(F,{children:[p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-history-max-entries",className:"ds-settings-row-label",children:"Maximum entries"}),i("small",{className:"ds-settings-row-help",children:"Starred entries are exempt from automatic pruning."})]}),i("div",{className:"ds-settings-row-control",children:i("select",{id:"ds-history-max-entries",className:"ds-select","aria-label":"Maximum history entries",value:String(e.historyMaxEntries),onChange:r=>t({historyMaxEntries:r.target.value}),children:o.map(r=>i("option",{value:String(r),children:aa(r)},r))})})]}),p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-history-max-days",className:"ds-settings-row-label",children:"Retention period"}),i("small",{className:"ds-settings-row-help",children:"Older non-starred entries are pruned automatically."})]}),i("div",{className:"ds-settings-row-control",children:i("select",{id:"ds-history-max-days",className:"ds-select","aria-label":"History retention period",value:String(e.historyMaxDays),onChange:r=>t({historyMaxDays:r.target.value}),children:n.map(r=>i("option",{value:String(r),children:da(r)},r))})})]})]})}function ua({includeStarred:e,clearing:t,onIncludeStarredChange:o,onCancel:n,onConfirm:r}){return p("div",{role:"alertdialog","aria-label":"Confirm clear activity history",className:"ds-settings-confirm",children:[p("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[i("strong",{style:{fontSize:12},children:"Clear all activity history?"}),p("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[i("input",{type:"checkbox",checked:e,onChange:s=>o(s.target.checked)}),i("span",{children:"Also delete starred entries"})]})]}),p("div",{style:{display:"flex",gap:6},children:[i("button",{type:"button",className:"ds-btn",disabled:t,onClick:n,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:t,onClick:r,children:t?"Clearing\u2026":"Confirm clear"})]})]})}function pa({rpc:e}){let[t,o]=b(!1),[n,r]=b(!1),[s,d]=b(!1),[a,l]=b(null),c=async()=>{d(!0),l(null);try{let u=await e.call(ct,{includeStarred:n});o(!1),r(!1),u?.ok?l(u.deletedCount===0?"No matching history entries to clear.":`Cleared ${u.deletedCount} history ${u.deletedCount===1?"entry":"entries"}.`):l("History storage is unavailable.")}catch{l("Could not clear history.")}finally{d(!1)}};return i("div",{className:`ds-settings-row ${t?"stacked":""}`,children:t?i(ua,{includeStarred:n,clearing:s,onIncludeStarredChange:r,onCancel:()=>o(!1),onConfirm:()=>void c()}):p(F,{children:[p("div",{className:"ds-settings-row-info",children:[i("span",{className:"ds-settings-row-label",children:"Clear history"}),i("small",{className:"ds-settings-row-help",children:"Remove stored dictation and refinement history from this machine."}),a?i("div",{role:"status",style:{fontSize:11.5,color:"var(--ds-text-muted)",marginTop:4},children:a}):null]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-btn ds-btn-danger",onClick:()=>{r(!1),o(!0)},children:"Clear history"})})]})})}function ma({rpc:e,values:t,onSave:o}){let n=N(()=>Go(t),[t]);return p("section",{id:"ds-sec-history",className:"ds-settings-section","aria-labelledby":"ds-history-privacy-title",children:[p("div",{className:"ds-settings-section-head",children:[i("h2",{id:"ds-history-privacy-title",className:"ds-settings-section-title",children:"History & Privacy"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>o({historyEnabled:String(!0),historyMaxEntries:String(500),historyMaxDays:String(90)}),children:"Reset"})]}),i(la,{enabled:n.historyEnabled,onToggle:()=>o({historyEnabled:String(!n.historyEnabled)})}),i(ca,{prefs:n,onSave:o}),i(pa,{rpc:e})]})}function fa({terms:e,atLimit:t,onRemove:o,onClearAll:n}){return p(F,{children:[i("div",{className:"ds-dict-well",children:e.length>0?i("ul",{className:"ds-dict-pills","aria-label":"Dictionary terms",children:e.map(r=>p("li",{className:"ds-dict-pill",children:[i("span",{className:"ds-dict-pill-text",children:r}),i("button",{type:"button",className:"ds-dict-pill-remove",onClick:()=>o(r),"aria-label":`Remove ${r}`,title:`Remove ${r}`,children:"\xD7"})]},r))}):i("span",{className:"ds-dict-empty",children:"No terms added yet. Type a term above or paste a comma-separated list."})}),p("div",{className:"ds-dict-footer",children:[p("span",{className:"ds-dict-count",children:[e.length===1?"1 term active":`${e.length} terms active`,t?` (max ${200})`:""]}),i("button",{type:"button",className:"ds-btn ds-dict-clear-btn",onClick:n,disabled:e.length===0,children:"Clear all"})]})]})}function ga({label:e,help:t,value:o,resetSignal:n,onChange:r}){let[s,d]=b(""),a=N(()=>Sn(o),[o]),l=a.length>=200;A(()=>{n>0&&d("")},[n]);let c=()=>{let m=s.trim();if(!m||l)return;let f=Vo(a,m);d(""),f.length!==a.length&&r(wn(f))};return p("div",{className:"ds-settings-row stacked",children:[p("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-dictionary-input",className:"ds-settings-row-label",children:e}),t&&i("small",{className:"ds-settings-row-help",children:t})]}),p("div",{className:"ds-dict-container",children:[p("div",{className:"ds-dict-input-row",children:[i("input",{id:"ds-dictionary-input",type:"text",className:"ds-dict-input",value:s,onChange:m=>d(m.target.value),onKeyDown:m=>{m.key==="Enter"&&(m.preventDefault(),c())},onPaste:m=>{let f=m.clipboardData?.getData("text");if(!f||!/[\r\n]/.test(f))return;m.preventDefault();let g=m.currentTarget.selectionStart??s.length,v=m.currentTarget.selectionEnd??s.length;d(s.slice(0,g)+f.replace(/[\r\n]+/g,", ")+s.slice(v))},placeholder:"Type a term and press Enter (or paste comma-separated)...",disabled:l}),i("button",{type:"button",className:"ds-btn ds-btn-primary ds-dict-add-btn",onClick:c,disabled:!s.trim()||l,children:"+ Add"})]}),i(fa,{terms:a,atLimit:l,onRemove:m=>r(wn(a.filter(f=>f!==m))),onClearAll:()=>{d(""),r("")}})]})]})}function ba(e,t,o){let n=e.options;if(n&&e.key==="inputLanguage"&&t&&!n.includes(t))n=[...n,t];else if(n&&e.key==="sttProvider"){let s=new Set(o);s.add("system"),n=n.filter(d=>s.has(d))}let r=!!(e.key==="sttProvider"&&t&&n&&!n.includes(t));return{optionValues:n,isUnconfiguredSelection:r}}function rr({field:e,values:t,availableSttProviders:o,resetSignal:n,disabled:r=!1,onSave:s}){if(e.key==="dictionary")return i(ga,{label:e.label,help:e.help,value:t.dictionary??"",resetSignal:n,onChange:u=>s({dictionary:u})});let d=t[e.key]??Ke[e.key]??"",{optionValues:a,isUnconfiguredSelection:l}=ba(e,d,o),c=`ds-setting-${e.key}`;return p("div",{className:`ds-settings-row ${e.multiline?"stacked":""}`,children:[p("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:c,className:"ds-settings-row-label",children:e.label}),e.help&&i("small",{className:"ds-settings-row-help",children:e.help})]}),i("div",{className:`ds-settings-row-control ${r?"disabled":""}`,children:a?p("select",{id:c,className:"ds-select",value:l?"":d,disabled:r,onChange:u=>s({[e.key]:u.target.value}),children:[l&&i("option",{value:"",disabled:!0,hidden:!0,children:`${Jo[d]??d} (Not configured)`}),a.map(u=>i("option",{value:u,children:Jo[u]??u},u))]}):e.multiline?i("textarea",{id:c,className:"ds-custom-prompt-input",value:t[e.key]??"",disabled:r,onChange:u=>s({[e.key]:u.target.value})}):i("input",{id:c,type:e.secret?"password":"text",className:"ds-select",value:t[e.key]??"",disabled:r,onChange:u=>s({[e.key]:u.target.value}),placeholder:e.secret?"Enter API key\u2026":void 0})})]})}function va({cleanupEnabled:e,onToggle:t}){return p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("span",{id:"ds-cleanup-enabled-label",className:"ds-settings-row-label",children:"Improve dictated text"}),i("small",{className:"ds-settings-row-help",children:"Automatically clean up grammar and clarity after voice dictation. Turn off to insert raw transcripts directly."})]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e,"aria-labelledby":"ds-cleanup-enabled-label",onClick:t})})]})}function ha({cleanupEnabled:e,providerOptions:t,selectedModel:o,isLoadingModels:n,modelsError:r,onSelectModel:s,onRefreshModels:d}){let a=o.isCustomOption?{value:o.encodedValue,label:`${o.providerDisplayName} \xB7 ${o.modelLabel}`}:null;return p("div",{className:"ds-settings-row",children:[p("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-setting-llmModel",className:"ds-settings-row-label",children:"Cleanup model"}),i("small",{className:"ds-settings-row-help",children:"Model used to polish Composer dictations. Your choice is remembered even when improvement is turned off."}),r?i("small",{role:"alert",className:"ds-settings-inline-error",children:r}):null]}),i("div",{className:`ds-settings-row-control ${e?"":"disabled"}`,children:i(ze,{id:"ds-setting-llmModel",ariaLabel:"Cleanup model",value:o.encodedValue,providerOptions:t,customOption:a,disabled:!e,isLoading:n,refreshDisabled:!e||n,refreshAriaLabel:"Refresh cleanup models",onChange:s,onRefresh:d})})]})}function ya({values:e,providerOptions:t,isLoadingModels:o,modelsError:n,availableSttProviders:r,resetSignal:s,onRefreshModels:d,onSave:a}){let l=ue(e),c=N(()=>wt(t,e.llmProvider,e.llmModel),[t,e.llmModel,e.llmProvider]),u=or["Draft Studio"]??[];return p("section",{id:"ds-sec-studio",className:"ds-settings-section","aria-labelledby":"ds-studio-title",children:[p("div",{className:"ds-settings-section-head",children:[i("h2",{id:"ds-studio-title",className:"ds-settings-section-title",children:"Draft Studio"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>{a({cleanupEnabled:String(!0),llmProvider:Ke.llmProvider,llmModel:Ke.llmModel,tone:Ke.tone,customPrompt:""})},children:"Reset"})]}),i(va,{cleanupEnabled:l,onToggle:()=>{let v=l?{cleanupEnabled:"false"}:{cleanupEnabled:"true",llmProvider:c.providerId,llmModel:c.modelId};a(v)}}),i(ha,{cleanupEnabled:l,providerOptions:t,selectedModel:c,isLoadingModels:o,modelsError:n,onSelectModel:v=>{let h=rt(v,t,c.providerId);h.selectedModelKey&&a({llmProvider:h.providerId,llmModel:h.actualModelId})},onRefreshModels:d}),u.filter(v=>!(v.key==="customPrompt"&&e.tone!=="custom")).map(v=>i(rr,{field:v,values:e,availableSttProviders:r,resetSignal:s,disabled:!l,onSave:a},v.key))]})}function xa(e){let[t,o]=b(e[0]?.id??"ds-sec-voice"),n=x(null);A(()=>{let s=n.current;if(!s)return;let d=()=>{let a=s.scrollTop+40,l=e[0]?.id??"ds-sec-voice";for(let c of e){let u=document.getElementById(c.id);u&&u.offsetTop-s.offsetTop<=a&&(l=c.id)}o(l)};return s.addEventListener("scroll",d,{passive:!0}),()=>s.removeEventListener("scroll",d)},[e]);let r=S(s=>{o(s);let d=document.getElementById(s);d&&typeof d.scrollIntoView=="function"&&d.scrollIntoView({behavior:"smooth",block:"start"})},[]);return{activeSectionId:t,scrollRef:n,jumpToSection:r}}function tr({category:e,id:t,titleId:o,values:n,availableSttProviders:r,resetSignal:s,onSave:d,onResetVoice:a}){let l=or[e]??[];return p("section",{id:t,className:"ds-settings-section","aria-labelledby":o,children:[p("div",{className:"ds-settings-section-head",children:[i("h2",{id:o,className:"ds-settings-section-title",children:e}),e!=="Connections"?i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>{e==="Voice & transcription"&&a(),d(Object.fromEntries(l.map(c=>[c.key,Ke[c.key]??""])))},children:"Reset"}):null]}),e==="Connections"?i("p",{className:"ds-settings-note",children:"Manage API keys in Zana\u2019s Draft Studio plugin settings."}):null,l.filter(c=>!(c.key==="customPrompt"&&n.tone!=="custom")).map(c=>i(rr,{field:c,values:n,availableSttProviders:r,resetSignal:s,onSave:d},c.key))]})}function Sa(e){let t=ge(),[o,n]=b({}),[r,s]=b(["system"]),[d,a]=b("Loading\u2026"),[l,c]=b(null),[u,m]=b(0),f=x(0),g=x(0),v=x({}),h=x(!0),y=x(e);y.current=e;let E=S(()=>{y.current.call(Pe).then(P=>{h.current&&s(ft(P))}).catch(()=>{})},[]),w=Pt({rpc:e,composerProviderId:t?.providerId,composerFamilyId:t?.familyId,lazy:!1,onRealtimeUpdate:E});Q(ut,E),Q(je,P=>{if(!h.current||g.current>0||!P||typeof P!="object")return;let M=Qo(P);v.current={...v.current,...M},n(v.current),Ee(v.current)}),A(()=>{h.current=!0;let P=!0;return y.current.call(he).then(M=>{if(!P)return;let T=Qo(M);v.current=T,n(T),Ee(T),a("Saved")}).catch(()=>{P&&a("Could not load settings")}),E(),()=>{P=!1,h.current=!1}},[E]);let C=S(P=>{let M=++f.current;g.current++;let T=v.current={...v.current,...P};n(T),Ee(T),a("Saving\u2026"),y.current.call(ie,T).then(()=>{M===f.current&&(c(null),a("Saved"))}).catch(()=>{M===f.current&&(c(T),a("Could not save settings."))}).finally(()=>{g.current=Math.max(0,g.current-1)})},[]),R=S(()=>m(P=>P+1),[]);return{values:o,availableSttProviders:r,providerOptions:w.providerOptions,isLoadingModels:w.isLoadingModels,modelsError:w.modelsError,status:d,failedPatch:l,resetSignal:u,refreshStatus:E,refreshModels:()=>w.loadModels(!0),save:C,triggerVoiceReset:R}}function ir({rpc:e,onBack:t,pluginId:o}){se();let n=Sa(e),r=N(()=>[{id:"ds-sec-voice",label:"Voice & transcription"},{id:"ds-sec-whisper",label:"Local Whisper"},{id:"ds-sec-audio",label:"Audio & Feedback"},{id:"ds-sec-studio",label:"Draft Studio"},{id:"ds-sec-history",label:"History & Privacy"},{id:"ds-sec-connections",label:"Connections"},...o?[{id:"ds-sec-visibility",label:"Visibility"}]:[]],[o]),{activeSectionId:s,scrollRef:d,jumpToSection:a}=xa(r);return p("div",{className:"ds-settings-shell",children:[p("div",{className:"ds-settings-topbar",children:[p("div",{className:"ds-settings-heading-group",children:[i("h1",{className:"ds-settings-title",children:"Settings"}),i("span",{className:"ds-settings-subtitle",children:"Configure voice and cleanup defaults"})]}),p("div",{className:"ds-settings-topbar-right",children:[p("div",{className:"ds-settings-status",children:[i("span",{role:"status",children:n.status}),n.failedPatch?i("button",{type:"button",className:"ds-btn",onClick:()=>n.save(n.failedPatch),children:"Retry"}):null]}),i("button",{type:"button",className:"ds-btn",onClick:t,children:"Back to Studio"})]})]}),p("div",{className:"ds-settings-body",children:[i("nav",{className:"ds-settings-nav","aria-label":"Settings sections",children:r.map(l=>i("button",{type:"button",className:"ds-settings-nav-item","aria-current":s===l.id?"true":void 0,onClick:()=>a(l.id),children:l.label},l.id))}),i("main",{className:"ds-settings-scroll",ref:d,children:p("div",{className:"ds-settings-content",children:[i(tr,{category:"Voice & transcription",id:"ds-sec-voice",titleId:"ds-voice-title",values:n.values,availableSttProviders:n.availableSttProviders,resetSignal:n.resetSignal,onSave:n.save,onResetVoice:n.triggerVoiceReset}),i("div",{id:"ds-sec-whisper",className:"ds-settings-section",children:i(Fo,{rpc:e,sttProvider:n.values.sttProvider??Ke.sttProvider,llmProvider:n.values.llmProvider,cleanupEnabled:n.values.cleanupEnabled,onApplyPreset:n.save,onReadyChange:n.refreshStatus})}),i(sa,{values:n.values,onSave:n.save}),i(ya,{values:n.values,providerOptions:n.providerOptions,isLoadingModels:n.isLoadingModels,modelsError:n.modelsError,availableSttProviders:n.availableSttProviders,resetSignal:n.resetSignal,onRefreshModels:n.refreshModels,onSave:n.save}),i(ma,{rpc:e,values:n.values,onSave:n.save}),i(tr,{category:"Connections",id:"ds-sec-connections",titleId:"ds-connections-title",values:n.values,availableSttProviders:n.availableSttProviders,resetSignal:n.resetSignal,onSave:n.save,onResetVoice:n.triggerVoiceReset}),o?i("div",{id:"ds-sec-visibility",className:"ds-settings-section",children:i(Ot,{pluginId:o})}):null]})})]})]})}function wa(e){try{return Gn(localStorage.getItem(e))}catch{return yt}}function Ea(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function Ta(){let[e,t]=b(null),o=x(null),[n,r]=b(null),s=x(null),d=S(l=>{o.current=l,t(l)},[]),a=S(l=>{s.current=l,r(l)},[]);return{draftHistoryId:e,draftHistoryIdRef:o,updateDraftHistoryId:d,resultHistoryId:n,resultHistoryIdRef:s,updateResultHistoryId:a}}function Ia({storageKey:e,activityBusy:t,snapshot:o,draftHistoryIdRef:n,resultHistoryIdRef:r,updateDraftHistoryId:s,updateResultHistoryId:d,applyParsedDraft:a}){let[l,c]=b(null);A(()=>{a(wa(e)),c(e)},[e,a]),A(()=>{l!==e||t||(!o.inputText.trim()&&n.current!==null&&s(null),!o.outputText.trim()&&r.current!==null&&d(null))},[l,e,o.inputText,o.outputText,t,n,r,s,d]),A(()=>{l===e&&Ea(e,o)},[l,e,o])}function sr(e,t){let o=Zt(e),n=x(!1),[r,s]=b(!1),[d,a]=b(""),[l,c]=b(""),u=Ta(),[m,f]=b("assistant"),[g,v]=b("assistant"),[h,y]=b("system"),[E,w]=b(""),[C,R]=b(I.improve),[P,M]=b("standard"),[T,B]=b("general"),[q,k]=b(Ae),[U,V]=b(""),oe=S(()=>{n.current=!0,s(!0)},[]),Z=S(D=>{a(D.inputText),c(D.outputText),u.updateDraftHistoryId(D.historyEntryId),u.updateResultHistoryId(D.resultHistoryEntryId),f(D.selectedProviderId),v(D.selectedModelId),n.current=D.userManuallySelected,s(D.userManuallySelected),y(D.sttProvider),w(D.sttModel),R(D.selectedPresetId),M(D.selectedToneId),B(D.selectedPromptStyle),k(D.targetLanguage),V(D.customPrompt)},[u.updateDraftHistoryId,u.updateResultHistoryId]),Y={inputText:d,outputText:l,historyEntryId:u.draftHistoryId,resultHistoryEntryId:u.resultHistoryId,selectedProviderId:m,selectedModelId:g,userManuallySelected:r||n.current,sttProvider:h,sttModel:E,selectedPresetId:C,selectedToneId:P,selectedPromptStyle:T,targetLanguage:q,customPrompt:U};return Ia({storageKey:o,activityBusy:t,snapshot:Y,draftHistoryIdRef:u.draftHistoryIdRef,resultHistoryIdRef:u.resultHistoryIdRef,updateDraftHistoryId:u.updateDraftHistoryId,updateResultHistoryId:u.updateResultHistoryId,applyParsedDraft:Z}),{inputText:d,setInputText:a,outputText:l,setOutputText:c,draftHistoryIdRef:u.draftHistoryIdRef,updateDraftHistoryId:u.updateDraftHistoryId,resultHistoryIdRef:u.resultHistoryIdRef,updateResultHistoryId:u.updateResultHistoryId,selectedProviderId:m,setSelectedProviderId:f,selectedModelId:g,setSelectedModelId:v,userManuallySelectedModel:n,markUserManuallySelected:oe,sttProvider:h,setSttProvider:y,sttModel:E,setSttModel:w,selectedPresetId:C,setSelectedPresetId:R,selectedToneId:P,setSelectedToneId:M,selectedPromptStyle:T,setSelectedPromptStyle:B,targetLanguage:q,setTargetLanguage:k,customPrompt:U,setCustomPrompt:V}}function ar(){let[e,t]=b(null),[o,n]=b(null),r=x(null),s=x(null),d=S(()=>{r.current&&(clearTimeout(r.current),r.current=null),s.current&&(clearTimeout(s.current),s.current=null)},[]);A(()=>d,[d]);let a=S((c,u=2500)=>{r.current&&clearTimeout(r.current),t(c),r.current=setTimeout(()=>{t(m=>m===c?null:m)},u)},[]),l=S((c,u=2500)=>{s.current&&clearTimeout(s.current),n(c),s.current=setTimeout(()=>{n(m=>m===c?null:m)},u)},[]);return{statusNotice:e,insertNotice:o,setStatusNotice:t,flashStatusNotice:a,flashInsertNotice:l}}function Ra(e,t,o){return e===I.translate||e===I.prompt?"standard":e===I.custom?"custom":e===I.improve?t:o||"technical"}function Ca(e){return e.presetId&&Ue.has(e.presetId)?e.presetId:e.targetLanguage?I.translate:e.promptStyle?I.prompt:e.tone==="custom"?I.custom:I.improve}function Pa({inputText:e,outputText:t,setInputText:o,flashStatusNotice:n,onPasteUnavailable:r}){let[s,d]=b(!1),[a,l]=b(!1),c=x(null),u=x(null);A(()=>()=>{c.current&&clearTimeout(c.current),u.current&&clearTimeout(u.current)},[]);let m=S(async()=>{let v=await po();if(v.status==="ok"){o(h=>De(h,v.text)),n("Pasted from clipboard into input draft!");return}if(v.status==="empty"){n("Clipboard is empty.");return}r?.(),n(`Clipboard access blocked \u2014 press ${uo()} to paste.`,4e3)},[n,r,o]),f=S(async()=>{e&&(await Te(e)?(l(!0),c.current&&clearTimeout(c.current),c.current=setTimeout(()=>l(!1),2e3),n("Input draft copied to clipboard!")):n("Failed to copy to clipboard.",3e3))},[n,e]),g=S(async()=>{t&&(await Te(t)?(d(!0),u.current&&clearTimeout(u.current),u.current=setTimeout(()=>d(!1),2e3),n("Refined output copied to clipboard!")):n("Failed to copy to clipboard.",3e3))},[n,t]);return{isCopiedInput:a,isCopiedOutput:s,handlePasteInput:m,handleCopyInput:f,handleCopyOutput:g}}function Aa({rpc:e,mountedRef:t,projectId:o,activeThreadId:n,inputText:r,setOutputText:s,draftHistoryIdRef:d,updateDraftHistoryId:a,updateResultHistoryId:l,selectedPresetId:c,selectedToneId:u,selectedPromptStyle:m,targetLanguage:f,customPrompt:g,activeProvider:v,activeModelId:h,flashStatusNotice:y}){let[E,w]=b(!1),[C,R]=b(null),P=x(0),M=S(()=>{P.current++,t.current&&w(!1)},[t]);A(()=>()=>{P.current++,t.current&&w(!1)},[t,o]);let T=S(async()=>{let q=r.trim();if(!q||E||!h||c===I.custom&&!g.trim())return;let k=tt.find(H=>H.id===c),U=c===I.custom,V=c===I.translate,oe=c===I.prompt,Z=Ra(c,u,k?.tone),Y=v?.id??"assistant",D=++P.current;w(!0);try{let H=await e.call(Nn,{text:q,tone:Z,...V?{targetLanguage:f}:{},...oe?{promptStyle:m}:{},...U?{customPrompt:g.trim()}:{},...!U&&!V&&!oe&&k?.instruction?{instruction:k.instruction}:{},llmProvider:Y,llmModel:h,source:"studio",presetId:c,...o?{projectId:o}:{},...n?{threadId:n}:{},...d.current?{historyEntryId:d.current}:{}});if(!t.current||P.current!==D)return;H.ok?(H.historyEntryId&&(a(H.historyEntryId),l(H.historyEntryId)),s(H.text),R(`${v?.displayName||Y}: ${H.llmModel||h}`)):y(H.message,4e3)}catch(H){if(!t.current||P.current!==D)return;y(H instanceof Error?H.message:"Refinement request failed.",4e3)}finally{t.current&&P.current===D&&w(!1)}},[h,v,n,g,d,y,r,E,t,o,e,c,m,u,s,f,a,l]),B=x(T);return B.current=T,{isRefining:E,lastUsedModel:C,handleRefine:T,handleRefineRef:B,invalidateRefinement:M}}function Ma(e,t,o,n){return S(r=>{if(r){if(e&&typeof e.updateText=="function")try{e.updateText(s=>De(s,r)),e.focus?.(),o("Inserted into Composer!"),n("Inserted into Composer!");return}catch{}if(t&&typeof t.toCompose=="function"){t.toCompose({initialPrompt:r,focusPrompt:!0}),o("Opened in New Thread Composer!"),n("Opened in New Thread Composer!");return}Te(r).then(s=>{n(s?"No active composer \u2014 copied prompt to clipboard.":"Composer focus unavailable.",3e3)})}},[e,o,n,t])}function dr(e){let[t,o]=b(!1),n=N(()=>e.outputText&&t?Lt(e.inputText,e.outputText):[],[e.inputText,e.outputText,t]),r=Aa(e),s=Pa(e),d=Ma(e.composer,e.navigate,e.flashInsertNotice,e.flashStatusNotice),a=S(()=>{e.inputText&&(r.invalidateRefinement(),e.setInputText(""),e.updateDraftHistoryId(null),e.flashStatusNotice("Draft cleared."))},[e.flashStatusNotice,e.inputText,e.setInputText,e.updateDraftHistoryId,r.invalidateRefinement]),l=S(()=>{e.outputText&&(r.invalidateRefinement(),e.setOutputText(""),o(!1),e.updateResultHistoryId(null),e.flashStatusNotice("Result cleared."))},[e.flashStatusNotice,e.outputText,e.setOutputText,e.updateResultHistoryId,r.invalidateRefinement]),c=S(()=>{e.outputText&&(r.invalidateRefinement(),e.setInputText(e.outputText),e.updateDraftHistoryId(e.resultHistoryIdRef.current),e.setOutputText(""),e.updateResultHistoryId(null),o(!1),e.flashStatusNotice("Refined output moved to input draft."))},[e.flashStatusNotice,e.outputText,e.resultHistoryIdRef,e.setInputText,e.setOutputText,e.updateDraftHistoryId,e.updateResultHistoryId,r.invalidateRefinement]),u=S(m=>{if(r.invalidateRefinement(),e.updateDraftHistoryId(null),e.updateResultHistoryId(null),e.setInputText(m.rawText),e.setOutputText(m.kind==="refinement"||m.outputText!==m.rawText?m.outputText:""),m.kind==="refinement"||m.presetId||m.targetLanguage||m.promptStyle||m.customPrompt){let f=Ca(m);e.setSelectedPresetId(f),m.tone&&pe.some(g=>g.id===m.tone)&&e.setSelectedToneId(m.tone),m.targetLanguage&&e.setTargetLanguage(xe(m.targetLanguage)?.code??Ae),m.promptStyle&&me.some(g=>g.id===m.promptStyle)?e.setSelectedPromptStyle(m.promptStyle):f===I.prompt&&e.setSelectedPromptStyle(mt),e.setCustomPrompt(m.customPrompt??"")}o(!1),e.setPendingLoadEntry(null),e.setSettingsOpen(!1),e.setActiveTab("studio"),e.flashStatusNotice("Loaded entry into Studio.")},[e.flashStatusNotice,e.setActiveTab,e.setCustomPrompt,e.setInputText,e.setOutputText,e.setPendingLoadEntry,e.setSelectedPresetId,e.setSelectedPromptStyle,e.setSelectedToneId,e.setSettingsOpen,e.setTargetLanguage,e.updateDraftHistoryId,e.updateResultHistoryId,r.invalidateRefinement]);return{isRefining:r.isRefining,lastUsedModel:r.lastUsedModel,showDiff:t,setShowDiff:o,isCopiedInput:s.isCopiedInput,isCopiedOutput:s.isCopiedOutput,diffTokens:n,handleRefine:r.handleRefine,handleRefineRef:r.handleRefineRef,handlePasteInput:s.handlePasteInput,handleCopyInput:s.handleCopyInput,handleCopyOutput:s.handleCopyOutput,handleClearDraft:a,handleClearResult:l,handleReplaceInput:c,insertTextIntoComposer:d,applyHistoryEntryToStudio:u}}function lr(e,t,o){let n=e||{};typeof n.sttProvider=="string"&&n.sttProvider&&t.setSttProvider(n.sttProvider),typeof n.sttModel=="string"&&t.setSttModel(n.sttModel),("cleanupEnabled"in n||"llmProvider"in n)&&t.setAutoCleanupEnabled(ue(n)),typeof n.llmProvider=="string"&&n.llmProvider&&n.llmProvider!=="none"?o({providerId:He(n.llmProvider),modelId:typeof n.llmModel=="string"&&n.llmModel?n.llmModel:void 0}):n.llmProvider==="none"&&o(null),e&&typeof e=="object"&&t.updateAudioPrefsIfChanged(Ee(n))}function cr(e){let[t,o]=b(null),n=x(!0),r=x(0),s=x(0),d=x(e.rpc);d.current=e.rpc;let a=x(e);a.current=e;let l=S(m=>{m&&((typeof m.cleanupEnabled=="boolean"||m.llmProvider)&&a.current.setAutoCleanupEnabled(ue(m)),m.sttProvider&&a.current.setSttProvider(m.sttProvider),typeof m.sttKeyConfigured=="boolean"&&a.current.setSttKeyConfigured(m.sttKeyConfigured),a.current.setAvailableSttProviders(ft(m)))},[]),c=S(()=>{let m=++r.current;d.current.call(Pe).then(f=>{n.current&&r.current===m&&l(f)}).catch(f=>{!n.current||r.current!==m||(console.warn(`[DraftStudio] ${Pe} failed:`,f),a.current.onErrorNotice?.("Could not refresh Draft Studio status."))})},[l]),u=S(()=>{let m=++s.current;d.current.call(he).then(f=>{!n.current||s.current!==m||lr(f,a.current,o)}).catch(f=>{!n.current||s.current!==m||(console.warn(`[DraftStudio] ${he} failed:`,f),a.current.onErrorNotice?.("Could not load Draft Studio settings."))})},[]);return Q(je,m=>{!n.current||!m||typeof m!="object"||(a.current.pendingPreferenceSavesRef?.current??0)>0||lr(m,a.current,o)}),A(()=>(n.current=!0,c(),u(),()=>{n.current=!1,r.current++,s.current++}),[u,c]),{mountedRef:n,savedLlmSettings:t,refreshStatus:c,loadStudioSettings:u}}async function Da(e,t,o,n){let r=await e.stop();if(!n.isCurrentOp())return;W("stop",o);let s=await Rt(n.rpcRef.current,r);if(!n.isCurrentOp())return;let d=await n.rpcRef.current.call(lt,{audio:s.base64,mimeType:s.mimeType,transcriptionOnly:!0,source:"studio",...n.projectId?{projectId:n.projectId}:{},...n.activeThreadId?{threadId:n.activeThreadId}:{},...typeof t=="number"?{audioDurationMs:t}:{},...n.draftHistoryIdRef.current?{historyEntryId:n.draftHistoryIdRef.current}:{}});n.isCurrentOp()&&(d.ok&&d.status==="ok"?(W("complete",o),d.historyEntryId&&n.updateDraftHistoryId(d.historyEntryId),n.setInputText(a=>De(a,d.text)),n.setDictationError(null)):d.ok&&d.status==="no-speech"?n.flashStatusNotice("No speech detected. Try speaking closer to the microphone.",4e3):d.ok||(W("error",o),n.flashStatusNotice(d.message,4e3),n.setDictationError(d.message),d.code==="MISSING_KEY"&&(n.setSttKeyConfigured(!1),n.refreshStatus())))}function ka(e,t,o){let n=x(null),r=x(null),s=S(()=>{n.current&&(clearInterval(n.current),n.current=null),r.current&&(clearInterval(r.current),r.current=null)},[]),d=S(()=>{s(),n.current=setInterval(()=>t(a=>a+1),1e3),r.current=setInterval(()=>{e.current&&o(e.current.getAudioLevel?.()??null)},100)},[e,s,o,t]);return{clearStudioTimers:s,startStudioTimers:d}}function Na({rpcRef:e,setSttProvider:t,setSttModel:o,setDictationError:n,refreshStatus:r,flashStatusNotice:s}){let d=S(l=>{t(l),n(null),e.current.call(ie,{sttProvider:l}).then(()=>r()).catch(()=>s("Could not update speech provider setting."))},[s,r,e,n,t]),a=S(l=>{o(l),e.current.call(ie,{sttModel:l}).catch(()=>s("Could not update speech model setting."))},[s,e,o]);return{handleSttProviderChange:d,handleSttModelChange:a}}function ur({rpc:e,mountedRef:t,projectId:o,activeThreadId:n,sttProvider:r,setSttProvider:s,setSttModel:d,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:c,refreshStatus:u,flashStatusNotice:m,startSession:f=Me}){let[g,v]=b(!0),[h,y]=b(["system"]),[E,w]=b(null),[C,R]=b(!1),[P,M]=b(!1),[T,B]=b(!1),[q,k]=b(0),[U,V]=b(null),[oe,Z]=b(()=>ke()),Y=x(oe);Y.current=oe;let D=x(null),H=x(null),le=x(!1),K=x(0),X=x(o);X.current=o;let Ne=x(e);Ne.current=e;let{clearStudioTimers:ee,startStudioTimers:ve}=ka(D,k,V),Le=Na({rpcRef:Ne,setSttProvider:s,setSttModel:d,setDictationError:w,refreshStatus:u,flashStatusNotice:m}),Ht=S(_=>{Z(j=>j.micDeviceId===_.micDeviceId&&j.micLabel===_.micLabel&&j.soundCuesEnabled===_.soundCuesEnabled&&j.soundCuesVolume===_.soundCuesVolume?j:_)},[]);A(()=>()=>{K.current++,le.current=!1,H.current=null,ee(),D.current&&(D.current.cancel(),D.current=null),t.current&&(R(!1),M(!1),B(!1),V(null))},[ee,t,o]);let O=S((_,j)=>()=>t.current&&K.current===_&&X.current===j,[t]),z=S(async _=>{let j=X.current,qe=++K.current,Ie=O(qe,j);M(!1),V(null),ee();let ce=D.current;D.current=null;let re=H.current;H.current=null;let Oe=re!==null?Math.max(0,Date.now()-re):void 0;if(ce){B(!0);try{await Da(ce,Oe,_,{rpcRef:Ne,isCurrentOp:Ie,projectId:j,activeThreadId:n,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:c,setDictationError:w,setSttKeyConfigured:v,refreshStatus:u,flashStatusNotice:m})}catch(Ze){if(!Ie())return;W("error",_),m(Ze instanceof Error?Ze.message:"Transcription failed.")}finally{Ie()&&B(!1)}}},[n,ee,a,m,O,u,c,l]),J=S(async(_,j)=>{if(w(null),fe(r)&&!g){W("error",j);let re=r==="openai"?"OpenAI":"Google Gemini";w(`API key required for direct ${re} speech-to-text. Switch to System (Zana Voice) below to dictate using host voice.`),m(`API key required for ${re}. Switch to System (Zana Voice) to dictate thoughts.`);return}let qe=X.current,Ie=++K.current,ce=O(Ie,qe);le.current=!0,R(!0);try{let re=W("start",j);if(re&&(await re,!ce()))return;let Oe=await(_.micDeviceId!==G?f({deviceId:_.micDeviceId}):f());if(!ce()){Oe.cancel();return}Oe.onError=Ze=>{ce()&&(D.current=null,H.current=null,M(!1),V(null),ee(),W("error",j),w(Ze.message),m(Ze.message))},Oe.onAutoStop=()=>{ce()&&(m("Recording limit reached. Transcribing captured audio."),z(j))},D.current=Oe,H.current=Date.now(),M(!0),k(0),ve()}catch(re){if(!ce())return;W("error",j),m(re instanceof Error?re.message:"Microphone access denied.")}finally{ce()&&(le.current=!1,R(!1))}},[ee,m,O,f,ve,z,g,r]),_e=S(async()=>{if(le.current||T)return;let _=Y.current,j={enabled:_.soundCuesEnabled,volume:_.soundCuesVolume};P?await z(j):await J(_,j)},[P,T,J,z]),ae=N(()=>{let _=new Set(h);return _.add("system"),Qt.filter(j=>_.has(j.id))},[h]);return{sttKeyConfigured:g,setSttKeyConfigured:v,availableSttProviders:h,setAvailableSttProviders:y,visibleSttOptions:ae,isCurrentSttAvailable:ae.some(_=>_.id===r),dictationError:E,setDictationError:w,isStarting:C,isRecording:P,isTranscribing:T,recordingSeconds:q,audioLevel:U,updateAudioPrefsIfChanged:Ht,handleToggleDictation:_e,handleSttProviderChange:Le.handleSttProviderChange,handleSttModelChange:Le.handleSttModelChange}}function pr({focusWindow:e,bringBack:t}){return se(),p("div",{className:"ds-container","data-testid":"ds-detached-placeholder",children:[i("style",{children:it}),i("div",{className:"ds-empty-state",children:p("div",{className:"ds-empty-card",children:[i("div",{className:"ds-empty-icon",children:i(_t,{})}),i("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is open in its own window"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Focus the floating window or bring Draft Studio back to this project tab."}),p("div",{style:{display:"flex",gap:8,marginTop:4},children:[i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:e,children:"Focus Window"}),i("button",{type:"button",className:"ds-btn",onClick:t,children:"Bring Back"})]})]})})]})}function La(e){let t=Cn();return t||(e&&e.replace(/^\/+/,"").toLowerCase()===Ve?"history":"studio")}function _a(e){let[t,o]=b(()=>La(e)),[n,r]=b(()=>Mn()),[s,d]=b(null);return A(()=>{e&&e.replace(/^\/+/,"").toLowerCase()===Ve&&(r(!1),o("history"))},[e]),A(()=>Pn(a=>{r(!1),o(a)}),[]),A(()=>Dn(()=>{r(!0)}),[]),{activeTab:t,setActiveTab:o,settingsOpen:n,setSettingsOpen:r,pendingLoadEntry:s,setPendingLoadEntry:d}}function Oa(e){let t=Jn(e.pluginId),o=Xn(),n=ge(),r=$e(),s=Ge(),d=We(),a=ot(n?.scope,r).threadId,l=_a(e.subPath),c=ar(),[u,m]=b(!1),f=sr(e.projectId,u),g=x(null),v=x(null),h=x(0),y=S(()=>{g.current?.focus()},[]),E=x({setAutoCleanupEnabled:T=>{},setSttKeyConfigured:T=>{},setAvailableSttProviders:T=>{},updateAudioPrefsIfChanged:T=>{},refreshStatus:()=>{}}),w=cr({rpc:t,setAutoCleanupEnabled:T=>E.current.setAutoCleanupEnabled(T),setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,setSttKeyConfigured:T=>E.current.setSttKeyConfigured(T),setAvailableSttProviders:T=>E.current.setAvailableSttProviders(T),updateAudioPrefsIfChanged:T=>E.current.updateAudioPrefsIfChanged(T),pendingPreferenceSavesRef:h,onErrorNotice:T=>c.flashStatusNotice(T)}),C=ao({rpc:t,mountedRef:w.mountedRef,composerProviderId:n?.providerId,composerFamilyId:n?.familyId,selectedProviderId:f.selectedProviderId,setSelectedProviderId:f.setSelectedProviderId,selectedModelId:f.selectedModelId,setSelectedModelId:f.setSelectedModelId,userManuallySelectedModel:f.userManuallySelectedModel,onManualModelSelect:f.markUserManuallySelected,savedLlmSettings:w.savedLlmSettings,pendingPreferenceSavesRef:h,onModelsRealtimeRefresh:w.refreshStatus,onErrorNotice:T=>c.flashStatusNotice(T)}),R=ur({rpc:t,mountedRef:w.mountedRef,projectId:e.projectId,activeThreadId:a,sttProvider:f.sttProvider,setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,setInputText:f.setInputText,refreshStatus:w.refreshStatus,flashStatusNotice:c.flashStatusNotice,startSession:e.startSession});E.current.setAutoCleanupEnabled=C.setAutoCleanupEnabled,E.current.setSttKeyConfigured=R.setSttKeyConfigured,E.current.setAvailableSttProviders=R.setAvailableSttProviders,E.current.updateAudioPrefsIfChanged=R.updateAudioPrefsIfChanged,E.current.refreshStatus=w.refreshStatus;let P=dr({rpc:t,mountedRef:w.mountedRef,composer:o,navigate:s,projectId:e.projectId,activeThreadId:a,inputText:f.inputText,setInputText:f.setInputText,outputText:f.outputText,setOutputText:f.setOutputText,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,resultHistoryIdRef:f.resultHistoryIdRef,updateResultHistoryId:f.updateResultHistoryId,selectedPresetId:f.selectedPresetId,setSelectedPresetId:f.setSelectedPresetId,selectedToneId:f.selectedToneId,setSelectedToneId:f.setSelectedToneId,selectedPromptStyle:f.selectedPromptStyle,setSelectedPromptStyle:f.setSelectedPromptStyle,targetLanguage:f.targetLanguage,setTargetLanguage:f.setTargetLanguage,customPrompt:f.customPrompt,setCustomPrompt:f.setCustomPrompt,activeProvider:C.activeProvider,activeModelId:C.activeModel?.id,setSettingsOpen:l.setSettingsOpen,setActiveTab:l.setActiveTab,setPendingLoadEntry:l.setPendingLoadEntry,flashStatusNotice:c.flashStatusNotice,flashInsertNotice:c.flashInsertNotice,onPasteUnavailable:y}),M=R.isStarting||R.isRecording||R.isTranscribing||P.isRefining;return A(()=>{m(M)},[M]),A(()=>{C.loadAvailableModels()},[C.loadAvailableModels]),{rpc:t,visibility:d,nav:l,notices:c,draft:f,sync:w,models:C,voice:R,actions:P,draftInputRef:g,customPromptInputRef:v}}function En(e){se();let t=Oa(e),[o,n]=b(!1),[r,s]=b(null),d=kt({onCopied:()=>t.notices.flashStatusNotice("Selected text copied to clipboard!"),onCopyFailed:()=>t.notices.flashStatusNotice("Failed to copy to clipboard.",3e3)}),a=S(()=>{t.nav.setSettingsOpen(!1),t.voice.updateAudioPrefsIfChanged(ke()),t.sync.loadStudioSettings(),t.sync.refreshStatus(),t.models.loadAvailableModels()},[t.models,t.nav,t.sync,t.voice]),l=S(h=>{if(!(h.ctrlKey||h.metaKey))return;let y=h.key.toLowerCase();y==="k"?(h.preventDefault(),t.nav.setSettingsOpen(!1),t.nav.setActiveTab("studio"),t.draft.setSelectedPresetId(I.custom),setTimeout(()=>t.customPromptInputRef.current?.focus(),0)):y==="enter"&&!t.nav.settingsOpen&&t.nav.activeTab==="studio"&&(h.preventDefault(),t.actions.handleRefineRef.current())},[t.actions.handleRefineRef,t.customPromptInputRef,t.draft,t.nav]);if(e.projectId&&!t.visibility.showInProjects)return i(Do,{pluginId:e.pluginId,headerActions:e.headerActions,reenablingProjectTab:o,reenableError:r,onReenable:()=>{e.pluginId&&(n(!0),s(null),Et(e.pluginId,{showInProjects:!0}).catch(h=>s(h instanceof Error?h.message:"Could not update plugin settings.")).finally(()=>n(!1)))}});let{activeProvider:c,activeModel:u,providerOptions:m}=t.models,f=pe.find(h=>h.id===t.draft.selectedToneId)?.label??t.draft.selectedToneId,g=me.find(h=>h.id===t.draft.selectedPromptStyle)?.label??t.draft.selectedPromptStyle,v=!!(!t.actions.isRefining&&t.draft.inputText.trim()&&u&&(t.draft.selectedPresetId!==I.custom||t.draft.customPrompt.trim()));return p("div",{className:"ds-container",onKeyDown:l,children:[i("style",{children:it}),i(Ao,{projectId:e.projectId,settingsOpen:t.nav.settingsOpen,activeTab:t.nav.activeTab,headerActions:e.headerActions,onSelectTab:h=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen&&a(),t.nav.setActiveTab(h)},onToggleSettings:()=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen?a():t.nav.setSettingsOpen(!0)}}),t.nav.pendingLoadEntry?i(Mo,{onCancel:()=>t.nav.setPendingLoadEntry(null),onConfirm:()=>t.actions.applyHistoryEntryToStudio(t.nav.pendingLoadEntry)}):null,t.nav.settingsOpen?i(ir,{rpc:t.rpc,pluginId:e.pluginId,onBack:a}):t.nav.activeTab==="history"?p("div",{className:"ds-history-tab-panel",children:[i(Ro,{rpc:t.rpc,projectId:e.projectId,onLoadIntoStudio:h=>{t.draft.inputText.trim()||t.draft.outputText.trim()?t.nav.setPendingLoadEntry(h):t.actions.applyHistoryEntryToStudio(h)},onInsertIntoComposer:t.actions.insertTextIntoComposer,onOpenSettings:()=>t.nav.setSettingsOpen(!0),onStatusNotice:t.notices.flashStatusNotice}),i(vn,{className:"ds-panel-foot ds-history-foot",insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice})]}):p("div",{className:"ds-studio-workspace",children:[p("main",{className:"ds-stage",children:[i(_o,{dictationError:t.voice.dictationError,showMissingKeyBanner:!!(fe(t.draft.sttProvider)&&!t.voice.sttKeyConfigured&&!t.voice.dictationError),modelErrorMessage:c?.error||t.models.modelsLoadError,sttProvider:t.draft.sttProvider,onSwitchToSystemStt:()=>t.voice.handleSttProviderChange("system")}),i(Oo,{inputText:t.draft.inputText,isCopiedInput:t.actions.isCopiedInput,textareaRef:t.draftInputRef,onChange:t.draft.setInputText,onPaste:()=>void t.actions.handlePasteInput(),onCopy:()=>void t.actions.handleCopyInput(),onClear:t.actions.handleClearDraft,onContextMenu:d.handleContextMenu}),i("div",{className:"ds-pipeline-bridge","aria-hidden":"true",children:i("span",{className:"ds-pipeline-chip",children:Jt(t.draft.selectedPresetId,f,t.draft.targetLanguage,g)})}),i(Ho,{outputText:t.draft.outputText,showDiff:t.actions.showDiff,diffTokens:t.actions.diffTokens,isCopiedOutput:t.actions.isCopiedOutput,insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice,lastUsedModel:t.actions.lastUsedModel,onSetShowDiff:t.actions.setShowDiff,onReplaceInput:t.actions.handleReplaceInput,onCopy:()=>void t.actions.handleCopyOutput(),onClear:t.actions.handleClearResult,onChange:t.draft.setOutputText,onContextMenu:d.handleContextMenu})]}),i(Lo,{sttProvider:t.draft.sttProvider,sttModel:t.draft.sttModel,sttKeyConfigured:t.voice.sttKeyConfigured,visibleSttOptions:t.voice.visibleSttOptions,isCurrentSttAvailable:t.voice.isCurrentSttAvailable,isStarting:t.voice.isStarting,isRecording:t.voice.isRecording,isTranscribing:t.voice.isTranscribing,recordingSeconds:t.voice.recordingSeconds,audioLevel:t.voice.audioLevel,onToggleDictation:()=>void t.voice.handleToggleDictation(),onSttProviderChange:t.voice.handleSttProviderChange,onSttModelChange:t.voice.handleSttModelChange,selectedPresetId:t.draft.selectedPresetId,selectedToneId:t.draft.selectedToneId,selectedPromptStyle:t.draft.selectedPromptStyle,targetLanguage:t.draft.targetLanguage,customPrompt:t.draft.customPrompt,customPromptInputRef:t.customPromptInputRef,isRefining:t.actions.isRefining,canRefine:v,onSelectPreset:t.draft.setSelectedPresetId,onSelectTone:t.draft.setSelectedToneId,onSelectPromptStyle:t.draft.setSelectedPromptStyle,onTargetLanguageChange:t.draft.setTargetLanguage,onCustomPromptChange:t.draft.setCustomPrompt,providerOptions:m,selectedGroupedModelValue:c&&u?Se(c.id,u.key||u.id):"",hasAnyModels:m.some(h=>h.models.length>0),isLoadingModels:t.models.isLoadingModels,lastUsedModel:t.actions.lastUsedModel,autoCleanupEnabled:t.models.autoCleanupEnabled,activeModelSummary:u?u.label||u.id:c?.displayName??"",onModelChange:t.models.handleGroupedModelChange,onRefreshModels:()=>t.models.loadAvailableModels({refresh:!0}),onToggleAutoCleanup:t.models.handleToggleAutoCleanup,onRefine:()=>void t.actions.handleRefine(),onInsertIntoComposer:()=>t.actions.insertTextIntoComposer(t.draft.outputText||t.draft.inputText),hasInputOrOutput:!!(t.draft.inputText||t.draft.outputText),hasOutput:!!t.draft.outputText})]}),i(Nt,{menu:d.menu,menuRef:d.menuRef,onCopy:()=>void d.handleCopySelection()})]})}var kp=Rn(e=>{se(),e.composer.customize({id:"draft-studio-mic",actions:[{id:"draft-studio-mic",component:co}]}),e.slots.navPanel?.({id:de,title:"Draft Studio",icon:"Sparkles",path:de,component:En}),e.slots.projectTab?.({id:gt,label:"Draft Studio",icon:"Sparkles",order:50,global:!1,header:"custom",detachable:!0,component:En,detachedPlaceholder:pr}),e.slots.settingsSection?.({id:"draft-studio-visibility",title:"Where Draft Studio Appears",description:"Choose whether Draft Studio appears inside projects and in chat composers.",component:Ot}),e.slots.commandPaletteAction?.({id:"open-draft-studio",title:"Draft Studio: Open Canvas",isAvailable:()=>!0,run:t=>{if(Wt("studio"),typeof t.toPluginPanel=="function"){t.toPluginPanel(de);return}t.navigate?.(`/${de}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-history",title:"Draft Studio: Open History",isAvailable:()=>!0,run:t=>{if(Wt("history"),typeof t.toPluginPanel=="function"){t.toPluginPanel(de,{subPath:Ve});return}t.navigate?.(`/${de}/${Ve}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-project",title:"Draft Studio: Open in This Project",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&typeof t.toProject=="function"&&t.toProject(t.projectId,{tabId:gt})}})});export{de as DRAFT_STUDIO_PANEL_PATH,gt as DRAFT_STUDIO_PROJECT_TAB_ID,kp as default};
