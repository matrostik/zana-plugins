function Xt(){let e=globalThis.__ZCC_PLUGIN_HOST__;if(!e)throw new Error("plugin host is not available");return e}function ue(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function Ue(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}async function Jt(e,t,o){return Xt().callRpc(e,t,o)}async function ut(e,t){return Xt().setSettings(e,t)}function Qt(e){return{__zccPluginApp:!0,setup:e}}function De(){return ue().useRpc?.()??Ue("useRpc")}function pt(e,t){ue().useRealtime?.(e,t)}function mt(){return ue().useSettings?.()??{values:void 0,isLoading:!0}}function ft(){return ue().useZccContext?.()??{projectId:null,threadId:null}}function gt(){return ue().useZccNavigate?.()??Ue("useZccNavigate")}function ke(){return ue().useComposer?.()??Ue("useComposer")}function bt(){return ue().useComposerView?.()??Ue("useComposerView")}var vt="zcc:draft-studio:switch-studio-tab",Ve=null;function ht(e){if(Ve=e,typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent(vt,{detail:{tab:e}}))}catch{}}function en(){let e=Ve;return Ve=null,e}function tn(e){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=o=>{let n=o.detail;(n?.tab==="studio"||n?.tab==="history")&&(Ve=null,e(n.tab))};return window.addEventListener(vt,t),()=>window.removeEventListener(vt,t)}function nn(e,t){if(typeof e=="boolean")return e;if(typeof e=="string"){let o=e.trim().toLowerCase();if(o==="true")return!0;if(o==="false")return!1}return t}function on(e){let t=e??{};if(t.composerMicEnabled!==void 0||typeof t.micVisibility!="string")return;let o=t.micVisibility.trim().toLowerCase();if(o==="off"||o==="false")return"off";if(o==="main"||o==="projects"||o==="both")return o;if(o==="true")return"both"}function No(e){let t=e??{};if(t.composerMicEnabled!==void 0)return nn(t.composerMicEnabled,!0);let o=on(t);return o!=="off"}function rn(e,t){return e.composerMicEnabled?e.legacyMicScope==="main"?!t:e.legacyMicScope==="projects"?t:e.legacyMicScope!=="off":!1}function yt(e){let t=e??{},o=on(t),n={showInProjects:nn(t.showInProjects,!0),composerMicEnabled:No(t)};return(o==="main"||o==="projects")&&(n.legacyMicScope=o),n}var Mo=["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/mp4"];var q=class extends Error{code;constructor(t,o){super(o),this.name="RecordingError",this.code=t}};function _o(e){return Mo.find(t=>e(t))??null}var Lo="audio/webm";function sn(){return{getUserMedia:e=>navigator.mediaDevices.getUserMedia(e),createRecorder:(e,t)=>new MediaRecorder(e,t?{mimeType:t}:void 0),isTypeSupported:e=>typeof MediaRecorder<"u"&&MediaRecorder.isTypeSupported(e)}}async function Oo(e,t){let o=t&&t!=="default"?t:void 0,n=o?{audio:{deviceId:{exact:o}}}:{audio:!0};try{return await e.getUserMedia(n)}catch(i){let s=i instanceof Error?i.name:"";if(s==="NotAllowedError"||s==="SecurityError")throw new q("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.");if(o&&(s==="OverconstrainedError"||s==="NotFoundError"))try{return await e.getUserMedia({audio:!0})}catch(d){let a=d instanceof Error?d.name:"";if(a==="NotAllowedError"||a==="SecurityError")throw new q("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.")}throw new q("MIC_UNAVAILABLE","No microphone is available. Connect one and try again.")}}function xt(e){return new Promise((t,o)=>{let n=new FileReader;n.onload=()=>{let i=typeof n.result=="string"?n.result:"";t(i.slice(i.indexOf(",")+1))},n.onerror=()=>o(new q("RECORDING_FAILED","The recording could not be read.")),n.readAsDataURL(e)})}async function Ho(e,t){let o=new Blob(e,{type:t});return{base64:await xt(o),mimeType:o.type||t}}function jo(e,t){if(!(e>0&&Number.isFinite(e)))return()=>{};let o=setTimeout(t,e);return()=>clearTimeout(o)}var Fo="That recording is too large to transcribe. Keep dictation shorter and try again.";function Uo(e,t){let o=Math.max(t,e),n=[],i=0,s=!1;return{chunks:n,get overflowed(){return s},add(d){return d.size===0||s?"ignored":i+d.size>o?(s=!0,"overflow"):(n.push(d),i+=d.size,i>=e?"limit-reached":"accepted")}}}function Vo(e,t){let o=new Promise((n,i)=>{e.onstop=()=>n(),e.onerror=()=>{let s=new q("RECORDING_FAILED","Recording stopped unexpectedly. Try again.");t(s),i(s)}});return o.catch(()=>{}),o}function zo(e,t,o,n){let i=Vo(e,n);return e.ondataavailable=s=>{let d=t.add(s.data);(d==="limit-reached"||d==="overflow")&&o()},e.start(1e3),i}async function $o(e,t,o,n){try{await e}finally{t()}if(o.overflowed)throw new q("RECORDING_FAILED",Fo);return Ho(o.chunks,n)}function Bo(e){let t=()=>{};return{stopRecorder(){t(),e.state!=="inactive"&&e.stop()},armTimer(o,n){t=jo(o,n)}}}function Go(e,t){let o=null;return{attach(n){o=n},detach(){o=null},autoStop(){e();let n=o?.onAutoStop;o&&(o.onAutoStop=void 0),n?.()},fail(n){e(),t();let i=o?.onError;o=null,i?.(n)}}}function Wo(e,t,o,n){let i=Uo(n.maxBytes??9437184,n.hardMaxBytes??10485760),{stopRecorder:s,armTimer:d}=Bo(e),a=Go(s,t);d(n.maxDurationMs??12e4,a.autoStop);let l=zo(e,i,a.autoStop,a.fail),u={onError:n.onError,onAutoStop:n.onAutoStop,async stop(){s();try{return await $o(l,t,i,e.mimeType||o)}finally{a.detach()}},cancel(){s(),t(),a.detach()}};return a.attach(u),u}var pe=e=>Yo(sn(),e);async function Yo(e=sn(),t={}){let o=await Oo(e,t.deviceId),n=Ko(o),i=o.getTracks(),s,d=()=>{for(let a of i)s&&a.removeEventListener?.("ended",s);n?.close(),i.forEach(a=>a.stop())};try{let a=_o(e.isTypeSupported)??Lo,l=e.createRecorder(o,a),u=Wo(l,d,a,t);return u.getAudioLevel=()=>n?.level()??null,s=()=>{let p=u.onError;u.cancel(),p?.(new q("MIC_UNAVAILABLE","Microphone disconnected. Check your device and try again."))},i.forEach(p=>p.addEventListener?.("ended",s)),u}catch(a){throw d(),a instanceof q?a:new q("RECORDING_FAILED",a instanceof Error?a.message:"The recording could not be started.")}}function Ko(e){let t;try{t=new AudioContext;let o=t.createMediaStreamSource(e),n=t.createAnalyser();n.fftSize=256,o.connect(n);let i=new Uint8Array(n.fftSize),s=t,d=!1;return{level(){if(s.state&&s.state!=="running")return null;n.getByteTimeDomainData(i);let a=i.reduce((l,u)=>l+((u-128)/128)**2,0)/i.length;return Math.min(1,Math.sqrt(a)*5)},close(){d||(d=!0,o.disconnect(),s.close().catch(a=>console.error("Draft Studio audio meter cleanup failed",a)))}}}catch(o){return t&&t.close().catch(n=>console.error("Draft Studio audio meter cleanup failed",n)),console.warn("Draft Studio audio meter unavailable",o),null}}var D=globalThis.__ZCC_HOST_REACT__;var hs=D.Children,ys=D.Component,xs=D.Fragment,Ss=D.StrictMode,ws=D.Suspense,Is=D.cloneElement,Ts=D.createContext,Rs=D.createElement,Cs=D.createRef,Es=D.forwardRef,As=D.isValidElement,Ps=D.lazy,Ds=D.memo,ks=D.startTransition,h=D.useCallback,Ns=D.useContext,Ms=D.useDebugValue,_s=D.useDeferredValue,R=D.useEffect,Ls=D.useId,Os=D.useImperativeHandle,Hs=D.useInsertionEffect,js=D.useLayoutEffect,M=D.useMemo,an=D.useReducer,y=D.useRef,g=D.useState,Fs=D.useSyncExternalStore,Us=D.useTransition,Vs=D.version;var B="default";function qo(e){if(typeof e!="string")return B;let t=e.trim().slice(0,256);return!t||t===B?B:t}function Zo(e){return typeof e!="string"?"":e.trim().slice(0,200)}function Xo(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function Jo(e){let t=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;return Number.isFinite(t)?Math.round(Math.min(100,Math.max(0,t))):75}function re(e){let t=e??{},o=qo(t.micDeviceId);return{micDeviceId:o,micLabel:o===B?"":Zo(t.micLabel),soundCuesEnabled:Xo(t.soundCuesEnabled),soundCuesVolume:Jo(t.soundCuesVolume)}}var ze="draftStudio.transcribe",ye="draftStudio.status",dn="draftStudio.rephrase",ln="draftStudio.availableModels",xe="draftStudio.settings.get",ie="draftStudio.settings.update",cn="draftStudio.history.list",un="draftStudio.history.star",pn="draftStudio.history.delete",$e="draftStudio.history.clear",mn="draftStudio.history.projects",Be="draftStudio:settingsChanged",Ge="draftStudio:modelsUpdated",fn="draftStudio:historyChanged",Q={state:"draftStudio.localWhisper.state",installRuntime:"draftStudio.localWhisper.installRuntime",cancelRuntimeInstall:"draftStudio.localWhisper.cancelRuntimeInstall",downloadModel:"draftStudio.localWhisper.downloadModel",cancelModelDownload:"draftStudio.localWhisper.cancelModelDownload",removeModel:"draftStudio.localWhisper.removeModel",selectModel:"draftStudio.localWhisper.selectModel",start:"draftStudio.localWhisper.start",stop:"draftStudio.localWhisper.stop"};var gn=["standard","grammar","casual","conversational","formal","technical","custom"];function We(e){if(Array.isArray(e?.availableSttProviders)){let o=new Set(e.availableSttProviders.filter(n=>typeof n=="string"&&n.length>0));return o.add("system"),Array.from(o)}let t=["system"];return typeof e?.sttProvider=="string"&&e.sttProvider.length>0&&e.sttProvider!=="system"&&e.sttKeyConfigured===!0&&t.push(e.sttProvider),t}var se="draft-studio",Ye="draft-studio",Se="history";function me(e,t){let o=t.trim();return o?e?/\s$/.test(e)?`${e}${o}`:`${e} ${o}`:o:e}var bn="zcc:draft-studio:audio-prefs:v1";function St(){try{if(typeof localStorage>"u")return null;let e=localStorage.getItem(bn);if(!e)return null;let t=JSON.parse(e);return!t||typeof t!="object"||Array.isArray(t)?null:re(t)}catch{return null}}function fe(){return St()??re({})}function ge(e){let t=re(e);try{typeof localStorage<"u"&&localStorage.setItem(bn,JSON.stringify({micDeviceId:t.micDeviceId,micLabel:t.micDeviceId===B?"":t.micLabel,soundCuesEnabled:String(t.soundCuesEnabled),soundCuesVolume:String(t.soundCuesVolume)}))}catch{}return t}var Qo="No speech detected.",wt={phase:"idle",notice:null,error:null};function vn(e,t){switch(t.type){case"START":return e.phase==="idle"||e.phase==="error"?{phase:"starting",notice:null,error:null}:e;case"STARTED":return e.phase==="starting"?{...e,phase:"recording"}:e;case"STOP":return e.phase==="recording"||e.phase==="starting"?{phase:"processing",notice:null,error:null}:e;case"CANCEL":return e.phase==="recording"||e.phase==="starting"?{...wt}:e;case"SUCCESS":case"NO_SPEECH":return e.phase!=="processing"?e:{phase:"idle",notice:t.type==="NO_SPEECH"?Qo:t.notice,error:null};case"CLEAR_NOTICE":return e.notice?{...e,notice:null}:e;case"FAILURE":return{phase:"error",notice:null,error:t.message}}}var we="draft-studio";function er(e){return we}function tr(){try{let e=Jt;return typeof e=="function"?e:void 0}catch{return}}function nr(){try{return typeof mt=="function"?mt():null}catch{return null}}function Ie(){try{return typeof bt=="function"?bt():null}catch{return null}}function Te(){try{return typeof ft=="function"?ft():null}catch{return null}}function Ke(){try{return typeof gt=="function"?gt():null}catch{return null}}function hn(){try{return typeof ke=="function"?ke():null}catch{return null}}function or(){try{return typeof De=="function"?De():null}catch{return null}}function yn(e){let t=or(),o=y(t);o.current=t;let n=y(e);return n.current=e,M(()=>({async call(i,s){let d=tr(),a=s!==void 0,l=async()=>{if(!d)throw new Error("Draft Studio RPC is unavailable in this environment.");return a?await d(we,i,s):await d(we,i)};if(n.current&&n.current!==we&&d)return l();let u=o.current;if(u)try{return a?await u.call(i,s):await u.call(i)}catch(p){if(d&&p instanceof Error&&/unknown rpc/i.test(p.message))return l();throw p}return l()}}),[])}function ae(e,t){try{typeof pt=="function"&&pt(e,t)}catch{}}function Re(){let t=nr()?.values,o=yt(t),[n,i]=g(null);return R(()=>{i(null)},[o.showInProjects,o.composerMicEnabled,o.legacyMicScope]),ae(Be,s=>{s&&typeof s=="object"&&i(yt(s))}),n??o}async function qe(e,t){if(typeof ut!="function")throw new Error("Plugin settings API is unavailable in this environment.");await ut(er(e),t)}var rr={start:[{frequency:523.25,offsetSec:0,durationSec:.11,type:"sine",peakFactor:.9},{frequency:659.25,offsetSec:.075,durationSec:.14,type:"sine",peakFactor:1}],stop:[{frequency:493.88,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85}],complete:[{frequency:659.25,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85},{frequency:783.99,offsetSec:.075,durationSec:.16,type:"sine",peakFactor:1}],error:[{frequency:329.63,offsetSec:0,durationSec:.12,type:"triangle",peakFactor:.9},{frequency:246.94,offsetSec:.095,durationSec:.16,type:"triangle",peakFactor:.9}]},Ze=null;function ir(){if(typeof window>"u")return null;let e=window.AudioContext??window.webkitAudioContext;return e?((!Ze||Ze.state==="closed")&&(Ze=new e),Ze):null}function xn(e,t,o){let n=e.currentTime,i=rr[t],s=null,d=0;for(let a of i){let l=e.createOscillator(),u=e.createGain(),p=n+a.offsetSec,m=p+a.durationSec,f=a.offsetSec+a.durationSec+.02,b=o*(a.peakFactor??1);f>=d&&(d=f,s=l),l.type=a.type??"sine",l.frequency.setValueAtTime(a.frequency,p),u.gain.setValueAtTime(1e-4,p),u.gain.exponentialRampToValueAtTime(Math.max(2e-4,b),p+.015),u.gain.exponentialRampToValueAtTime(1e-4,m),l.connect(u),u.connect(e.destination),l.start(p),l.stop(m+.02)}return{finalOsc:s,totalDurationSec:d}}function Sn(e,t){let o=Math.ceil(t*1e3)+40;return new Promise(n=>{let i=!1,s=null,d=()=>{i||(i=!0,s!==null&&clearTimeout(s),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("ended",d),n())};if(e&&typeof e.addEventListener=="function")e.addEventListener("ended",d,{once:!0});else if(e&&"onended"in e){let a=e.onended;e.onended=function(l){typeof a=="function"&&a.call(this,l),d()}}s=setTimeout(d,o)})}async function sr(e){if(e.state!=="suspended")return e.state==="running";let t=null;try{return await Promise.race([e.resume(),new Promise(o=>{t=setTimeout(o,750)})]),e.state!=="suspended"}catch{return!1}finally{t!==null&&clearTimeout(t)}}function W(e,t){if(!t.enabled)return null;let o=Math.min(100,Math.max(0,t.volume));if(!Number.isFinite(o)||o<=0)return null;try{let n=ir();if(!n)return null;let i=o/100*.2;if(n.state==="suspended")return(async()=>{if(!await sr(n))return;let{finalOsc:l,totalDurationSec:u}=xn(n,e,i);await Sn(l,u)})().catch(()=>{});let{finalOsc:s,totalDurationSec:d}=xn(n,e,i);return Sn(s,d)}catch{return null}}var It=16e3,wn=44,Ne=2,ar="This recording couldn't be prepared for Local Whisper. Try again.",dr=async(e,t)=>{let n=await new OfflineAudioContext(1,1,t).decodeAudioData(e),i=Array.from({length:n.numberOfChannels},(s,d)=>n.getChannelData(d));return{sampleRate:n.sampleRate,channels:i}};function lr(e){if(e.length===0)return new Float32Array(0);if(e.length===1)return e[0];let t=Math.min(...e.map(n=>n.length)),o=new Float32Array(t);for(let n=0;n<t;n+=1){let i=0;for(let s of e)i+=s[n];o[n]=i/e.length}return o}function cr(e,t){let o=e.length*Ne,n=new Uint8Array(wn+o),i=new DataView(n.buffer),s=(d,a)=>{for(let l=0;l<a.length;l+=1)i.setUint8(d+l,a.charCodeAt(l))};s(0,"RIFF"),i.setUint32(4,36+o,!0),s(8,"WAVE"),s(12,"fmt "),i.setUint32(16,16,!0),i.setUint16(20,1,!0),i.setUint16(22,1,!0),i.setUint32(24,t,!0),i.setUint32(28,t*Ne,!0),i.setUint16(32,Ne,!0),i.setUint16(34,8*Ne,!0),s(36,"data"),i.setUint32(40,o,!0);for(let d=0;d<e.length;d+=1){let a=Math.max(-1,Math.min(1,e[d]));i.setInt16(wn+d*Ne,a<0?a*32768:a*32767,!0)}return n}function ur(e){let t=atob(e),o=new Uint8Array(t.length);for(let n=0;n<t.length;n+=1)o[n]=t.charCodeAt(n);return o.buffer}async function pr(e,t=dr){let o;try{let n=await t(ur(e.base64),It);if(n.sampleRate!==It)throw new Error("decoder ignored the requested sample rate");o=cr(lr(n.channels),It)}catch{throw new q("RECORDING_FAILED",ar)}return{base64:await xt(new Blob([o],{type:"audio/wav"})),mimeType:"audio/wav"}}async function Xe(e,t,o=pr){return(await e.call(ye).catch(()=>null))?.audioFormat==="wav"?o(t):t}var mr="Draft Studio returned an unexpected response. Try again.",fr="Dictation failed. Try again.",gr=4e3;function br(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function vr(e){return typeof e=="object"&&e!==null&&!("ok"in e&&"status"in e)}function Me(e,t){if(e==null)return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0};if(e==="global"||typeof e=="object"&&e.kind==="global"){let o=typeof e=="object"?e:null;return{projectId:o?.projectId||void 0,threadId:o?.threadId||void 0}}if(typeof e=="object"){let o="projectId"in e&&e.projectId!==void 0,n="threadId"in e&&e.threadId!==void 0;return{projectId:(o?e.projectId:t?.projectId)||void 0,threadId:(n?e.threadId:t?.threadId)||void 0}}return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0}}async function hr(e,t,o){let n=await Xe(e,t),i=await e.call(ze,{audio:n.base64,mimeType:n.mimeType,source:"composer",...o.projectId?{projectId:o.projectId}:{},...o.threadId?{threadId:o.threadId}:{},...typeof o.audioDurationMs=="number"?{audioDurationMs:o.audioDurationMs}:{}});if(!br(i))throw new Error(mr);return i}function In(e){return e instanceof Error&&e.message?e.message:fr}function Ce(e){return{enabled:e.soundCuesEnabled,volume:e.soundCuesVolume}}function yr(e,t,o,n=fe()){if(!e.ok){W("error",Ce(n)),o({type:"FAILURE",message:e.message});return}if(e.status==="no-speech"){o({type:"NO_SPEECH"});return}W("complete",Ce(n)),t.updateText(s=>me(s,e.text)),t.focus();let i=e.refineNotice?`Inserted the raw transcript. ${e.refineNotice.message}`:"Added to draft.";o({type:"SUCCESS",notice:i})}function xr(e,t,o,n){return t()?(e.onError=i=>{t()&&n(i)},e.onAutoStop=()=>{t()&&o()},e):(e.cancel(),null)}function Sr(e,t,o,n,i,s){let d=a=>{W("error",Ce(s())),i({type:"FAILURE",message:In(a)})};return e.then(a=>{if(!a)return null;let l=xr(a,o,n,u=>{t.current=null,d(u)});return l&&(t.current=l),l},a=>(o()&&d(a),null))}function wr(e,t,o){let n=y(null),i=y(null),s=y(0),d=y(!0),a=h(()=>{s.current++,i.current=null,n.current&&(n.current.cancel(),n.current=null),t({type:"CANCEL"})},[t]);R(()=>(d.current=!0,()=>{d.current=!1,a()}),[a]);let l=h(async()=>{let f=i.current?await i.current:n.current;return n.current=null,f},[]),u=h(async(f,b)=>{let v=++s.current,x=()=>d.current&&s.current===v,w=W("start",Ce(b)),S=Sr((async()=>w&&(await w,!x())?null:await(b.micDeviceId!==B?e({deviceId:b.micDeviceId}):e()))(),n,x,f,t,o);i.current=S,await S&&x()&&t({type:"STARTED"}),i.current===S&&(i.current=null)},[t,o,e]),p=h(()=>d.current,[]),m=h(()=>n.current?.getAudioLevel?.()??null,[]);return{start:u,takeSession:l,cancel:a,isMounted:p,getAudioLevel:m}}function Tn({startSession:e=pe,noticeDurationMs:t=gr}={}){let o=ke(),n=Ie(),i=Te(),s=De(),d=y(s);d.current=s;let[a,l]=an(vn,wt),u=y(a.phase);u.current=a.phase;let p=y(null),m=y(fe()),f=y(null),b=h(()=>m.current,[]),{start:v,takeSession:x,cancel:w,isMounted:I,getAudioLevel:S}=wr(e,l,b),[A,T]=g(null),[O,H]=g(0),[_,F]=g(!1),P=y({});P.current=Me(n?.scope,i),R(()=>{let k=!0;return d.current.call(xe).then(N=>{if(!k||!vr(N))return;let V=ge(N);p.current=V,(u.current==="idle"||u.current==="error")&&(m.current=V)}).catch(()=>{}),()=>{k=!1}},[]),R(()=>{if(a.phase!=="recording"){T(null),H(0);return}let k=Date.now();f.current=k;let N=()=>{T(S()),H(Math.floor((Date.now()-k)/1e3))};N();let V=setInterval(N,100);return()=>clearInterval(V)},[S,a.phase]),R(()=>{if(!a.notice)return;let k=setTimeout(()=>{l({type:"CLEAR_NOTICE"})},t);return()=>clearTimeout(k)},[t,a.notice]);let E=h(()=>{l({type:"CLEAR_NOTICE"})},[]),U=h(async()=>{let k=m.current,N=f.current;f.current=null;let V=N!==null?Math.max(0,Date.now()-N):void 0;l({type:"STOP"});let K=await x();if(!(!I()||!K))try{let X=await K.stop();if(!I())return;W("stop",Ce(k));let L=await hr(s,X,{...P.current,audioDurationMs:V});if(!I())return;yr(L,o,l,k)}catch(X){if(!I())return;W("error",Ce(k)),l({type:"FAILURE",message:In(X)})}},[o,I,s,x]),Y=h(async()=>{let k=St()??p.current??re({});m.current=k,F(!1),l({type:"START"}),await v(()=>{F(!0),U()},k)},[U,v]),Z=h(()=>{a.phase==="recording"||a.phase==="starting"?U():a.phase!=="processing"&&Y()},[Y,U,a.phase]);return{phase:a.phase,error:a.error,notice:a.notice,level:A,seconds:O,autoStopped:_,onClick:Z,cancel:w,clearNotice:E,beginDictation:Y,finishDictation:U}}var Tt=`/* Base Container */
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

/* 1. Idle: Oval Capsule Pill with Signature Crimson Border containing only the mic icon */
.ds-mic.ds-phase-idle {
  width: 58px;
  height: 36px;
  border-radius: 9999px;
  background: var(--ds-pill-bg, #181920);
  border: 1px solid rgba(239, 68, 68, 0.35);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.12);
  padding: 0;
  justify-content: center;
  cursor: pointer;
}

.ds-mic.ds-phase-idle:hover {
  background: #20222c;
  border-color: rgba(239, 68, 68, 0.75);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.28);
  transform: scale(1.04);
}

.ds-mic.ds-phase-idle:active {
  transform: scale(0.97);
}

.ds-mic.ds-phase-idle .ds-idle-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background: transparent;
  border: none;
  box-shadow: none;
  color: var(--text-secondary, #cbd5e1);
  cursor: pointer;
  padding: 0;
  transition: color 0.15s ease;
}

.ds-mic.ds-phase-idle:hover .ds-idle-icon {
  color: #ffffff;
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
  padding: 0 10px;
}

.ds-mic-error {
  color: var(--danger-color, #ef4444);
}

@media (prefers-reduced-motion: reduce) {
  .ds-pill-waveform.animated .ds-pill-waveform-bar { animation: none; height: 8px; }
  .ds-pill-waveform-bar { transition: none; }
  .ds-mic-spinner { animation: none; }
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
`;var Rn="zcc-ext-draft-studio-styles";function ee(){if(typeof document>"u")return;let e=document.getElementById(Rn);e||(e=document.createElement("style"),e.id=Rn,document.head.appendChild(e)),e.textContent!==Tt&&(e.textContent=Tt)}var Cn=globalThis.__ZCC_HOST_REACT__,$=Cn.Fragment;function r(e,t,o){return Cn.createElement(e,o===void 0?t:{...t,key:o})}var c=r;var Tr="Dictation",Rr={idle:"Start dictation",starting:"Stop dictation",recording:"Stop dictation",processing:"Transcribing",error:"Start dictation"},En={position:"absolute",width:1,height:1,padding:0,margin:-1,overflow:"hidden",clip:"rect(0, 0, 0, 0)",whiteSpace:"nowrap",border:0};function An({startSession:e=pe}){let t=Re(),o=Ie(),n=Te(),i=!!Me(o?.scope,n).projectId;return rn(t,i)?r(Cr,{startSession:e}):null}function Cr({startSession:e=pe}){ee();let{phase:t,error:o,notice:n,onClick:i,cancel:s,clearNotice:d,level:a,seconds:l,autoStopped:u}=Tn({startSession:e}),p=t==="starting"||t==="recording"||t==="processing",m=t==="idle"&&!!n,f=`${Math.floor(l/60)}:${String(l%60).padStart(2,"0")}`;return c("div",{className:`ds-mic ds-dictation-pill ds-phase-${t} ${m?"ds-has-notice":""}`,onClick:m?d:void 0,title:m?"Click to dismiss":void 0,children:[r("button",{type:"button",className:`ds-mic-button ds-mic-${t} ${p?"ds-pill-btn-stop":"ds-idle-icon"}`,"aria-label":Tr,"aria-pressed":t==="recording"||t==="starting",title:Rr[t],disabled:t==="processing",onClick:i,style:m?{display:"none"}:void 0,children:t==="idle"||t==="error"?r("svg",{viewBox:"0 0 24 24",width:"16",height:"16","aria-hidden":"true",focusable:"false",children:r("path",{d:"M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0h-2a5 5 0 0 1-10 0H5Zm6 9h2v-3h-2v3Z",fill:"currentColor"})}):t==="processing"?r("span",{className:"ds-mic-spinner","aria-hidden":"true"}):r("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:r("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2.5",fill:"currentColor"})})}),m?c("span",{role:"status",className:"ds-notice-content",children:[r("span",{className:"ds-notice-check",children:"\u2713"}),r("span",{className:"ds-pill-status",children:n})]}):null,t==="starting"?c($,{children:[c("div",{className:"ds-pill-timer-badge",children:[r("div",{className:"ds-pill-dot ds-pill-dot-starting"}),r("span",{className:"ds-pill-timer-text",children:"0:00"})]}),c("div",{className:"ds-pill-center",role:"status",children:[r("span",{className:"ds-mic-spinner","aria-hidden":"true"}),r("span",{className:"ds-pill-status",children:"Requesting microphone\u2026"})]})]}):null,t==="recording"?c($,{children:[c("div",{className:"ds-pill-timer-badge",children:[r("div",{className:"ds-pill-dot"}),c("span",{className:"ds-pill-timer-text",children:[r("span",{className:"ds-sr-only",style:En,children:"Recording "}),f]})]}),c("div",{className:"ds-pill-center",role:"status",children:[a===null?r("span",{className:"ds-sr-only",style:En,children:"Audio meter unavailable"}):null,r("span",{className:`ds-pill-waveform ${a===null?"animated":""}`,"aria-label":"Microphone audio activity",role:"meter","aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":Math.round((a??.3)*100),children:[.4,.7,1,.7,.4].map((b,v)=>r("span",{className:"ds-pill-waveform-bar",style:a!==null?{height:`${Math.max(3,a*b*20)}px`}:void 0},v))}),r("span",{className:"ds-pill-status",children:"Listening..."}),a!==null&&a<.015&&l>=5?r("span",{className:"ds-mic-quiet-warning",children:"No audio detected \u2014 check your microphone."}):null]})]}):null,t==="processing"?c($,{children:[r("div",{className:"ds-pill-timer-badge",children:r("span",{className:"ds-pill-timer-text",children:f})}),r("div",{className:"ds-pill-center",role:"status",children:c("span",{className:"ds-pill-status",children:[r("span",{className:"ds-mic-spinner","aria-hidden":"true"})," ",u?"Recording limit reached. ":"","Transcribing and refining\u2026"]})})]}):null,t==="starting"||t==="recording"?r("button",{type:"button",className:"ds-mic-cancel ds-pill-btn-cancel",onClick:s,"aria-label":"Cancel recording",title:"Cancel recording",children:r("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:r("path",{d:"M18 6L6 18M6 6l12 12",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round"})})}):null,t==="error"&&o?r("span",{role:"alert",className:"ds-pill-status ds-mic-error",children:o}):null]})}async function de(e){if(!e)return!1;if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.writeText=="function")try{return await navigator.clipboard.writeText(e),!0}catch{}if(typeof document<"u"){let t=document.createElement("textarea");t.value=e,t.setAttribute("readonly",""),t.style.position="fixed",t.style.top="-9999px",t.style.left="-9999px",t.style.opacity="0";try{if(document.body.appendChild(t),t.focus(),t.select(),document.execCommand("copy"))return!0}catch{}finally{t.parentNode&&t.parentNode.removeChild(t)}}return!1}var Je=[{code:"auto",label:"Detect automatically"},{code:"af",label:"Afrikaans"},{code:"ar",label:"Arabic"},{code:"hy",label:"Armenian"},{code:"az",label:"Azerbaijani"},{code:"eu",label:"Basque"},{code:"be",label:"Belarusian"},{code:"bn",label:"Bengali"},{code:"bs",label:"Bosnian"},{code:"bg",label:"Bulgarian"},{code:"ca",label:"Catalan"},{code:"zh",label:"Chinese"},{code:"hr",label:"Croatian"},{code:"cs",label:"Czech"},{code:"da",label:"Danish"},{code:"nl",label:"Dutch"},{code:"en",label:"English"},{code:"et",label:"Estonian"},{code:"fi",label:"Finnish"},{code:"fr",label:"French"},{code:"gl",label:"Galician"},{code:"ka",label:"Georgian"},{code:"de",label:"German"},{code:"el",label:"Greek"},{code:"gu",label:"Gujarati"},{code:"he",label:"Hebrew"},{code:"hi",label:"Hindi"},{code:"hu",label:"Hungarian"},{code:"is",label:"Icelandic"},{code:"id",label:"Indonesian"},{code:"ga",label:"Irish"},{code:"it",label:"Italian"},{code:"ja",label:"Japanese"},{code:"kn",label:"Kannada"},{code:"kk",label:"Kazakh"},{code:"ko",label:"Korean"},{code:"lv",label:"Latvian"},{code:"lt",label:"Lithuanian"},{code:"mk",label:"Macedonian"},{code:"ms",label:"Malay"},{code:"ml",label:"Malayalam"},{code:"mt",label:"Maltese"},{code:"mr",label:"Marathi"},{code:"ne",label:"Nepali"},{code:"no",label:"Norwegian"},{code:"fa",label:"Persian"},{code:"pl",label:"Polish"},{code:"pt",label:"Portuguese"},{code:"pa",label:"Punjabi"},{code:"ro",label:"Romanian"},{code:"ru",label:"Russian"},{code:"sr",label:"Serbian"},{code:"sk",label:"Slovak"},{code:"sl",label:"Slovenian"},{code:"es",label:"Spanish"},{code:"sw",label:"Swahili"},{code:"sv",label:"Swedish"},{code:"tl",label:"Tagalog"},{code:"ta",label:"Tamil"},{code:"te",label:"Telugu"},{code:"th",label:"Thai"},{code:"tr",label:"Turkish"},{code:"uk",label:"Ukrainian"},{code:"ur",label:"Urdu"},{code:"vi",label:"Vietnamese"},{code:"cy",label:"Welsh"}],be="en",Rt=Je.filter(e=>e.code!=="auto");function le(e){if(typeof e!="string")return;let t=e.trim().toLowerCase();if(t)return Rt.find(o=>o.code.toLowerCase()===t||o.label.toLowerCase()===t)}var Er={improve:"Improve writing",executive:"Summarize",spec:"Technical spec",custom:"Custom",translate:"Translate"},Ar={standard:"Standard",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom"},Qe={composer:"Composer",home:"Home",studio:"Draft Studio"},Ct={system:"Zana Voice","local-whisper":"Local Whisper","google-gemini":"Google Gemini",google:"Google Gemini",openai:"OpenAI",anthropic:"Anthropic",assistant:"Zana Assistant"};function Pn(e){if(e.presetId==="translate"||e.targetLanguage){let n=e.targetLanguage?le(e.targetLanguage)?.label??e.targetLanguage:null;return n?`Translate \xB7 ${n}`:"Translate"}let t=e.presetId?Er[e.presetId]:null,o=e.tone?Ar[e.tone]??e.tone:null;return t==="Improve writing"&&o?`Improve \xB7 ${o}`:t||(o?`Refinement \xB7 ${o}`:"Refinement")}function et(e){return e.kind==="dictation"?"Dictation":e.kind==="dictation_cleanup"?e.presetId||e.targetLanguage?`Dictation + ${Pn(e)}`:"Dictation + Cleanup":Pn(e)}function tt(e){if(e===null||!Number.isFinite(e)||e<0)return null;if(e<1e3)return`${Math.round(e)}ms`;let t=Math.round(e/1e3);if(t<60)return`${t}s`;let o=Math.floor(t/60),n=t%60;return`${o}m ${String(n).padStart(2,"0")}s`}function Dn(e,t=Date.now()){let o=Math.max(0,Math.floor((t-e)/1e3));if(o<60)return"Just now";let n=Math.floor(o/60);if(n<60)return`${n}m ago`;let i=Math.floor(n/60);if(i<24)return`${i}h ago`;try{return new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric"})}catch{return`${Math.floor(i/24)}d ago`}}function kn(e){try{return new Date(e).toLocaleString(void 0,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}catch{return String(e)}}function Nn(e,t=Date.now()){let o=new Date(t);o.setHours(0,0,0,0);let n=new Date(o.getTime()-864e5),i={Today:[],Yesterday:[],Earlier:[]};for(let s of e)s.createdAt>=o.getTime()?i.Today.push(s):s.createdAt>=n.getTime()?i.Yesterday.push(s):i.Earlier.push(s);return["Today","Yesterday","Earlier"].filter(s=>i[s].length>0).map(s=>({label:s,entries:i[s]}))}function Et(e){let t=e.trim();return`${t?t.split(/\s+/).length:0} words \xB7 ${e.length} chars`}var Pr=globalThis.__ZCC_HOST_REACT_DOM__;var At=Pr?.createPortal;function Dr(e,t){if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement){let i=e.selectionStart??0,s=e.selectionEnd??0;return i!==s?e.value.slice(i,s):""}if(typeof window>"u"||typeof window.getSelection!="function")return"";let o=window.getSelection();if(!o||o.isCollapsed||o.rangeCount===0)return"";let n=o.toString();if(!n)return"";if(t){let i=o.anchorNode?t.contains(o.anchorNode):!1,s=o.focusNode?t.contains(o.focusNode):!1;if(!i&&!s)return""}return n}function kr(e,t,o){R(()=>{if(!e)return;let n=d=>{t.current&&!t.current.contains(d.target)&&o(!1)},i=d=>{d.key==="Escape"&&(d.preventDefault(),o(!0))},s=()=>o(!1);return document.addEventListener("mousedown",n),document.addEventListener("keydown",i),window.addEventListener("scroll",s,!0),window.addEventListener("blur",s),()=>{document.removeEventListener("mousedown",n),document.removeEventListener("keydown",i),window.removeEventListener("scroll",s,!0),window.removeEventListener("blur",s)}},[e,t,o])}function Nr(e){e&&e.isConnected&&typeof e.focus=="function"&&e.focus({preventScroll:!0})}function nt(e){let[t,o]=g(null),n=y(null),i=y(null),s=y(e?.onCopied),d=y(e?.onCopyFailed);s.current=e?.onCopied,d.current=e?.onCopyFailed;let a=h((p=!1)=>{let m=i.current;i.current=null,o(null),p&&Nr(m)},[]),l=h(p=>{let m=Dr(p.target,p.currentTarget);if(!m){i.current=null,o(null);return}p.preventDefault(),p.stopPropagation();let f=typeof document<"u"?document.activeElement:null;i.current=f instanceof HTMLElement&&f!==document.body?f:p.target instanceof HTMLElement?p.target:p.currentTarget,o({x:p.clientX,y:p.clientY,text:m})},[]),u=h(async()=>{if(!t)return;let p=t.text;a(!0),await de(p)?s.current?.():d.current?.()},[a,t]);return kr(!!t,n,a),{menu:t,menuRef:n,closeMenu:a,handleContextMenu:l,handleCopySelection:u}}function ot({menu:e,menuRef:t,onCopy:o}){let n=y(null);if(R(()=>{e&&n.current?.focus({preventScroll:!0})},[e]),!e)return null;let i=typeof window<"u"&&window.innerWidth>0?window.innerWidth:1024,s=typeof window<"u"&&window.innerHeight>0?window.innerHeight:768,d=Math.max(8,Math.min(e.x,i-156)),a=Math.max(8,Math.min(e.y,s-44)),l=r("div",{ref:t,className:"ds-context-menu",role:"menu","aria-label":"Selection actions",style:{left:d,top:a},onMouseDown:u=>u.preventDefault(),children:c("button",{ref:n,type:"button",role:"menuitem",className:"ds-context-menu-item",onClick:o,children:[r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1Zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 16H8V7h11v14Z"})}),r("span",{children:"Copy"})]})});return typeof At=="function"&&typeof document<"u"&&document.body?At(l,document.body):l}function Mn(e){return e?e.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]+/gu)||[]:[]}var _n=1200;function rt(e,t){if(!e&&!t)return[];if(e===t)return[{type:"unchanged",text:e}];if(!e)return[{type:"added",text:t}];if(!t)return[{type:"removed",text:e}];let o=Mn(e),n=Mn(t),i=o.length,s=n.length;if(i>_n||s>_n)return[{type:"removed",text:e},{type:"added",text:t}];let d=s+1,a=new Uint32Array((i+1)*d);for(let f=1;f<=i;f++){let b=f*d,v=(f-1)*d,x=o[f-1];for(let w=1;w<=s;w++)if(x===n[w-1])a[b+w]=a[v+(w-1)]+1;else{let I=a[b+(w-1)],S=a[v+w];a[b+w]=I>S?I:S}}let l=[],u=i,p=s;for(;u>0||p>0;){let f=u*d,b=(u-1)*d;u>0&&p>0&&o[u-1]===n[p-1]?(l.push({type:"unchanged",text:o[u-1]}),u--,p--):p>0&&(u===0||a[f+(p-1)]>=a[b+p])?(l.push({type:"added",text:n[p-1]}),p--):u>0&&(p===0||a[f+(p-1)]<a[b+p])&&(l.push({type:"removed",text:o[u-1]}),u--)}l.reverse();let m=[];for(let f of l)m.length>0&&m[m.length-1].type===f.type?m[m.length-1].text+=f.text:m.push({...f});return m}function Mr({rawText:e,outputText:t,onContextMenu:o}){let n=M(()=>rt(e,t),[t,e]);return c("div",{className:"ds-history-text-card",children:[r("div",{className:"ds-pane-header",children:r("span",{className:"ds-pane-title",children:"Word Diff (Raw \u2192 Refined)"})}),r("div",{className:"ds-history-text-body","data-testid":"history-diff-view",onContextMenu:o,children:n.map((i,s)=>r("span",{className:i.type==="added"?"ds-diff-added":i.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:i.text},s))})]})}function _r({entry:e,hasDistinctOutput:t,onContextMenu:o}){let n=e.kind==="refinement"?"Original Input":t?"Raw Transcript":"Transcript";return c($,{children:[t?c("div",{className:"ds-history-text-card",children:[c("div",{className:"ds-pane-header",children:[r("span",{className:"ds-pane-title",children:"Refined Output"}),r("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Et(e.outputText)})]}),r("div",{className:"ds-history-text-body",onContextMenu:o,children:e.outputText})]}):null,c("div",{className:"ds-history-text-card",children:[c("div",{className:"ds-pane-header",children:[r("span",{className:"ds-pane-title",children:n}),r("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Et(e.rawText)})]}),r("div",{className:"ds-history-text-body",onContextMenu:o,children:e.rawText})]})]})}function Ln({entry:e,hasDistinctOutput:t,showDiff:o,onStatusNotice:n}){let i=nt({onCopied:()=>n?.("Selected text copied to clipboard!"),onCopyFailed:()=>n?.("Failed to copy to clipboard.")});return c($,{children:[e.customPrompt?c("div",{className:"ds-history-text-card",children:[r("div",{className:"ds-pane-header",children:r("span",{className:"ds-pane-title",children:"Custom Instructions"})}),r("div",{className:"ds-history-text-body",style:{fontSize:12,color:"var(--ds-text-muted)"},onContextMenu:i.handleContextMenu,children:e.customPrompt})]}):null,o&&t?r(Mr,{rawText:e.rawText,outputText:e.outputText,onContextMenu:i.handleContextMenu}):r(_r,{entry:e,hasDistinctOutput:t,onContextMenu:i.handleContextMenu}),r(ot,{menu:i.menu,menuRef:i.menuRef,onCopy:()=>void i.handleCopySelection()})]})}function Lr({entry:e,projectName:t,onOpenThread:o}){let n=tt(e.audioDurationMs),i=tt(e.processingDurationMs);return c($,{children:[c("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"},children:[c("div",{className:"ds-history-meta-row",children:[r("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:et(e)}),r("span",{className:"ds-source-badge",children:Qe[e.source]??e.source}),t?r("span",{className:"ds-badge ds-badge-project",children:t}):null,r("span",{children:kn(e.createdAt)})]}),e.threadId&&o?r("button",{type:"button",className:"ds-btn",style:{padding:"4px 9px",fontSize:11},onClick:()=>o(e.threadId),children:"Open thread"}):null]}),c("div",{className:"ds-history-meta-row",children:[e.sttProvider?c("span",{className:"ds-pill",children:["STT: ",Ct[e.sttProvider]??e.sttProvider,e.sttModel?` (${e.sttModel})`:""]}):null,e.llmProvider?c("span",{className:"ds-pill",children:["LLM: ",Ct[e.llmProvider]??e.llmProvider,e.llmModel?` (${e.llmModel})`:""]}):null,n?c("span",{className:"ds-pill",children:["Recorded: ",n]}):null,i?c("span",{className:"ds-pill",children:["Processed: ",i]}):null]})]})}function Or({entry:e,primaryText:t,hasDistinctOutput:o,showDiff:n,copiedTarget:i,onToggleDiff:s,onCopyText:d,onLoadIntoStudio:a,onInsertIntoComposer:l,onToggleStar:u,onDelete:p}){return c("div",{className:"ds-history-actions-bar",children:[r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:()=>a(e),children:"Load into Studio"}),r("button",{type:"button",className:"ds-btn",onClick:()=>l(t),children:"Insert into Composer"}),r("button",{type:"button",className:"ds-btn",onClick:()=>d(t,"output"),children:i==="output"?"Copied":o?"Copy Output":"Copy"}),o?c($,{children:[r("button",{type:"button",className:"ds-btn",onClick:()=>d(e.rawText,"raw"),children:i==="raw"?"Copied Raw":"Copy Raw"}),r("button",{type:"button",className:"ds-btn","aria-pressed":n,onClick:s,children:n?"View Clean":"View Diff"})]}):null,c("button",{type:"button",className:"ds-btn","aria-pressed":e.starred,onClick:()=>u(e),children:[r("span",{className:e.starred?"ds-star-active":void 0,children:e.starred?"\u2605":"\u2606"}),r("span",{children:e.starred?"Starred":"Star"})]}),r("button",{type:"button",className:"ds-btn ds-btn-danger",style:{marginLeft:"auto"},onClick:()=>p(e),children:"Delete"})]})}function On({entry:e,projectName:t,showDiff:o,onToggleDiff:n,onCopyText:i,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l,onOpenThread:u,onStatusNotice:p,copiedTarget:m}){let f=e.rawText!==e.outputText,b=e.outputText||e.rawText;return c("section",{className:"ds-history-detail-pane","aria-label":"Activity details",children:[c("div",{className:"ds-history-detail-header",children:[r(Lr,{entry:e,projectName:t,onOpenThread:u}),r(Or,{entry:e,primaryText:b,hasDistinctOutput:f,showDiff:o,copiedTarget:m,onToggleDiff:n,onCopyText:i,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l})]}),e.refineNotice?c("div",{role:"status",style:{padding:"8px 12px",borderRadius:6,background:"rgba(234, 179, 8, 0.1)",border:"1px solid rgba(234, 179, 8, 0.3)",color:"#fde047",fontSize:12},children:["Cleanup fallback: ",e.refineNotice.message]}):null,r(Ln,{entry:e,hasDistinctOutput:f,showDiff:o,onStatusNotice:p})]})}var Pt=`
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
`,_e=`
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
${Pt}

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
`;var Hn=50,Hr=180;function jr(e){let[t,o]=g(""),[n,i]=g(""),[s,d]=g("all"),[a,l]=g("all"),[u,p]=g(!1),[m,f]=g(e?"project":"all"),[b,v]=g("");R(()=>{f(e?"project":"all"),v("")},[e]),R(()=>{let S=setTimeout(()=>i(t.trim()),Hr);return()=>clearTimeout(S)},[t]);let x=e?m==="project"?e:null:b||null,w=!!(n||s!=="all"||a!=="all"||u||b),I=h(()=>{o(""),i(""),d("all"),l("all"),p(!1),v("")},[]);return{searchInput:t,setSearchInput:o,debouncedQuery:n,typeFilter:s,setTypeFilter:d,sourceFilter:a,setSourceFilter:l,starredOnly:u,setStarredOnly:p,scopeMode:m,setScopeMode:f,selectedProjectFilter:b,setSelectedProjectFilter:v,effectiveProjectId:x,hasActiveFilters:w,resetFilters:I}}function Fr(e){let[t,o]=g([]),n=h(()=>{e.current.call(mn).then(s=>{s&&Array.isArray(s.projects)&&o(s.projects)}).catch(()=>{})},[e]);R(()=>{n()},[n]);let i=M(()=>new Map(t.map(s=>[s.id,s.name])),[t]);return{projects:t,projectNameById:i,loadProjects:n}}function Ur(e,t,o,n,i){return h(async s=>{try{let d=await e.current.call(un,{id:s.id,starred:!s.starred});if(!d?.ok||!d.entry){i?.("Could not update star status.");return}t&&!d.entry.starred?(o(a=>a.filter(l=>l.id!==s.id)),n(a=>Math.max(0,a-1))):o(a=>a.map(l=>l.id===s.id?d.entry:l))}catch{i?.("Could not update star status.")}},[i,e,o,n,t])}function Vr(e,t,o,n){return h(async i=>{try{let s=await e.current.call(pn,{id:i.id});if(!s?.ok||!s.deleted){n?.("Could not delete history entry.");return}t(d=>d.filter(a=>a.id!==i.id)),o(d=>Math.max(0,d-1)),n?.("History entry deleted.")}catch{n?.("Could not delete history entry.")}},[n,e,t,o])}function zr(e,t,o,n){let[i,s]=g(!1),d=h(async a=>{s(!0);try{let l=await e.current.call($e,{projectId:t,includeStarred:a});if(!l?.ok){n?.("Could not clear history.");return}n?.(l.deletedCount===0?"No matching entries were cleared.":`Cleared ${l.deletedCount} history ${l.deletedCount===1?"entry":"entries"}.`),await o()}catch{n?.("Could not clear history.")}finally{s(!1)}},[t,n,o,e]);return{clearing:i,clearHistory:d}}function $r(e,t){let[o,n]=g([]),[i,s]=g(0),[d,a]=g(!1),[l,u]=g(!0),[p,m]=g(!0),[f,b]=g(!0),[v,x]=g(!1),[w,I]=g(null),S=y(0),A=h(async(T={})=>{let O=++S.current,H=T.append===!0;H?x(!0):b(!0),I(null);try{let _=await e.current.call(cn,{query:t.query||void 0,type:t.type,source:t.source,projectId:t.projectId,starredOnly:t.starredOnly,limit:T.limit??Hn,offset:T.offset??0});if(S.current!==O)return;let F=Array.isArray(_?.entries)?_.entries:[];n(P=>H?[...P,...F]:F),s(typeof _?.total=="number"?_.total:F.length),a(!!_?.hasMore),u(_?.historyEnabled!==!1),m(_?.storageAvailable!==!1)}catch(_){if(S.current!==O)return;I(_ instanceof Error?_.message:"Could not load activity history.")}finally{S.current===O&&(b(!1),x(!1))}},[t.projectId,t.query,t.source,t.starredOnly,t.type,e]);return{entries:o,setEntries:n,total:i,setTotal:s,hasMore:d,historyEnabled:l,storageAvailable:p,loading:f,loadingMore:v,error:w,fetchEntries:A}}function Br({entriesRef:e,starredOnly:t,setEntries:o,setTotal:n,fetchEntries:i,loadProjects:s}){ae(fn,d=>{let a=d&&typeof d=="object"?d:{},l=Math.max(Hn,e.current.length);if(a.action==="deleted"&&typeof a.id=="string"){if(!e.current.some(u=>u.id===a.id))return;o(u=>u.filter(p=>p.id!==a.id)),n(u=>Math.max(0,u-1));return}if(a.action==="starred"&&typeof a.id=="string"&&typeof a.starred=="boolean"){let u=e.current.some(p=>p.id===a.id);t&&a.starred&&!u?i({offset:0,limit:l,append:!1}):u&&t&&!a.starred?(o(p=>p.filter(m=>m.id!==a.id)),n(p=>Math.max(0,p-1))):u&&o(p=>p.map(m=>m.id===a.id?{...m,starred:a.starred}:m));return}if(a.action==="settingsChanged"){i({offset:0,limit:l,append:!1});return}i({offset:0,limit:l,append:!1}),(!a.action||a.action==="recorded"||a.action==="cleared"||a.action==="pruned")&&s()})}function jn({rpc:e,projectId:t,onStatusNotice:o}){let n=y(e);n.current=e;let i=jr(t),{projects:s,projectNameById:d,loadProjects:a}=Fr(n),[l,u]=g(null),p=$r(n,{query:i.debouncedQuery,type:i.typeFilter,source:i.sourceFilter,projectId:i.effectiveProjectId,starredOnly:i.starredOnly}),m=y(p.entries);m.current=p.entries;let f=h(()=>p.fetchEntries({offset:0,append:!1}),[p.fetchEntries]);R(()=>{f()},[f]),Br({entriesRef:m,starredOnly:i.starredOnly,setEntries:p.setEntries,setTotal:p.setTotal,fetchEntries:p.fetchEntries,loadProjects:a});let b=Ur(n,i.starredOnly,p.setEntries,p.setTotal,o),v=Vr(n,p.setEntries,p.setTotal,o),{clearing:x,clearHistory:w}=zr(n,i.effectiveProjectId,f,o),I=M(()=>p.entries.length===0?null:p.entries.find(S=>S.id===l)??p.entries[0],[p.entries,l]);return{...i,...p,clearing:x,toggleStar:b,deleteEntry:v,clearHistory:w,projects:s,projectNameById:d,selectedEntry:I,setSelectedId:u}}var Gr=`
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

${Pt}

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
`;function Wr({projectId:e,scopeMode:t,onScopeModeChange:o,selectedProjectFilter:n,onSelectedProjectFilterChange:i,projects:s}){return e?c("div",{className:"ds-segmented",role:"group","aria-label":"Project scope",children:[r("button",{type:"button",className:`ds-segmented-btn ${t==="project"?"active":""}`,"aria-pressed":t==="project",onClick:()=>o("project"),children:"This project"}),r("button",{type:"button",className:`ds-segmented-btn ${t==="all"?"active":""}`,"aria-pressed":t==="all",onClick:()=>o("all"),children:"All activity"})]}):s.length===0?null:c("select",{className:"ds-select",style:{width:"auto",minWidth:130},"aria-label":"Filter by project",value:n,onChange:d=>i(d.target.value),children:[r("option",{value:"",children:"All projects"}),s.map(d=>r("option",{value:d.id,children:d.name},d.id))]})}function Yr({search:e,onSearchChange:t,typeFilter:o,onTypeFilterChange:n,sourceFilter:i,onSourceFilterChange:s,starredOnly:d,onStarredToggle:a,projectId:l,scopeMode:u,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,effectiveProjectId:b,projects:v,total:x,onRequestClear:w}){let I=b?"Clear project history":"Clear all";return c("div",{className:"ds-history-toolbar",children:[c("div",{className:"ds-history-search-wrap",children:[r("input",{type:"search",className:"ds-history-search","aria-label":"Search history",placeholder:"Search dictations & refinements\u2026",value:e,onChange:S=>t(S.target.value)}),e?r("button",{type:"button",className:"ds-history-search-clear","aria-label":"Clear search",onClick:()=>t(""),children:"\xD7"}):null]}),r("div",{className:"ds-segmented",role:"group","aria-label":"Activity type filter",children:[{id:"all",label:"All"},{id:"dictation",label:"Dictations"},{id:"refinement",label:"Refinements"}].map(S=>r("button",{type:"button",className:`ds-segmented-btn ${o===S.id?"active":""}`,"aria-pressed":o===S.id,onClick:()=>n(S.id),children:S.label},S.id))}),c("select",{className:"ds-select",style:{width:"auto",minWidth:120},"aria-label":"Filter by source",value:i,onChange:S=>s(S.target.value),children:[r("option",{value:"all",children:"All sources"}),r("option",{value:"composer",children:"Composer"}),r("option",{value:"home",children:"Home"}),r("option",{value:"studio",children:"Draft Studio"})]}),r(Wr,{projectId:l,scopeMode:u,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,projects:v}),c("button",{type:"button",className:`ds-btn ${d?"ds-btn-primary":""}`,"aria-pressed":d,onClick:a,children:[r("span",{children:d?"\u2605":"\u2606"}),r("span",{children:"Starred"})]}),c("div",{style:{marginLeft:"auto",display:"flex",alignItems:"center",gap:8},children:[r("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:x===1?"1 entry":`${x} entries`}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:x===0,onClick:w,children:I})]})]})}function Kr({onOpenSettings:e}){return c("div",{className:"ds-history-banner",role:"status",children:[r("span",{children:"History recording is paused. New dictations and refinements will not be saved."}),r("button",{type:"button",className:"ds-btn",style:{padding:"3px 9px",fontSize:11},onClick:e,children:"Open Settings"})]})}function qr({heading:e,includeStarred:t,clearing:o,onIncludeStarredChange:n,onCancel:i,onConfirm:s}){return c("div",{className:"ds-history-confirm-bar",role:"alertdialog","aria-label":"Confirm clear history",children:[c("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[r("strong",{children:e}),c("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[r("input",{type:"checkbox",checked:t,onChange:d=>n(d.target.checked)}),r("span",{children:"Also delete starred entries"})]})]}),c("div",{style:{display:"flex",gap:6},children:[r("button",{type:"button",className:"ds-btn",disabled:o,onClick:i,children:"Cancel"}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:o,onClick:s,children:o?"Clearing\u2026":"Confirm Clear"})]})]})}function Zr({storageAvailable:e,error:t,loading:o,hasActiveFilters:n,onRetry:i,onResetFilters:s}){return e?t?r("div",{className:"ds-empty-state",children:c("div",{className:"ds-empty-card",role:"alert",children:[r("div",{style:{fontSize:14,fontWeight:600},children:"Could not load history"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:t}),r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:i,children:"Retry"})]})}):o?r("div",{className:"ds-empty-state",children:r("span",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Loading activity history\u2026"})}):r("div",{className:"ds-empty-state",children:c("div",{className:"ds-empty-card",children:[r("div",{style:{fontSize:14,fontWeight:600},children:n?"No matching history entries":"No activity recorded yet"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:n?"Try clearing your search or adjusting filters to see more entries.":"Dictate from any composer or Draft Studio \u2014 or refine text in Studio \u2014 and it will appear here automatically."}),n?r("button",{type:"button",className:"ds-btn",onClick:s,children:"Reset filters"}):null]})}):r("div",{className:"ds-empty-state",children:c("div",{className:"ds-empty-card",children:[r("div",{style:{fontSize:14,fontWeight:600},children:"History storage is unavailable"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Draft Studio needs host database storage to save and browse dictation history."})]})})}function Xr({entry:e,isSelected:t,projectName:o,onSelect:n}){let i=(e.outputText||e.rawText).trim();return c("button",{type:"button",className:`ds-history-row ${t?"selected":""}`,"aria-current":t?"true":void 0,onClick:n,children:[c("div",{className:"ds-history-row-top",children:[c("div",{className:"ds-history-row-badges",children:[r("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:et(e)}),r("span",{className:"ds-source-badge",children:Qe[e.source]??e.source})]}),e.starred?r("span",{className:"ds-star-active","aria-label":"Starred",children:"\u2605"}):null]}),r("div",{className:"ds-history-snippet",children:i}),c("div",{className:"ds-history-row-meta",children:[r("span",{children:Dn(e.createdAt)}),o?r("span",{children:o}):null]})]})}function Jr({entries:e,selectedId:t,projectNameById:o,scopeMode:n,hasMore:i,loadingMore:s,onSelect:d,onLoadMore:a}){let l=M(()=>Nn(e),[e]);return c("aside",{className:"ds-history-list-pane","aria-label":"Activity history list",children:[l.map(u=>c("div",{children:[r("div",{className:"ds-history-group-header",children:u.label}),u.entries.map(p=>{let m=n==="all"&&p.projectId?o.get(p.projectId)??p.projectId:null;return r(Xr,{entry:p,isSelected:t===p.id,projectName:m,onSelect:()=>d(p.id)},p.id)})]},u.label)),i?r("div",{style:{padding:12,textAlign:"center"},children:r("button",{type:"button",className:"ds-btn",disabled:s,onClick:a,children:s?"Loading\u2026":"Load more"})}):null]})}function Fn({rpc:e,projectId:t,onLoadIntoStudio:o,onInsertIntoComposer:n,onOpenSettings:i,onStatusNotice:s}){let d=Ke(),a=jn({rpc:e,projectId:t,onStatusNotice:s}),l=a.selectedEntry?.id??null,[u,p]=g(null),[m,f]=g(null),b=y(null),[v,x]=g(!1),[w,I]=g(!1),S=l!==null&&u===l,A=l!==null&&m?.entryId===l?m.target:null;R(()=>()=>{b.current&&clearTimeout(b.current)},[]);let T=E=>{p(null),f(null),a.setSelectedId(E)},O=async(E,U)=>{let Y=a.selectedEntry?.id??null;if(!await de(E)){s?.("Failed to copy to clipboard.");return}Y&&(f({entryId:Y,target:U}),b.current&&clearTimeout(b.current),b.current=setTimeout(()=>f(k=>k?.entryId===Y&&k.target===U?null:k),2e3)),s?.(U==="raw"?"Raw text copied to clipboard.":"Text copied to clipboard.")},H=async()=>{let E=w;x(!1),I(!1),await a.clearHistory(E)},_=!a.storageAvailable||!!a.error||a.loading||a.entries.length===0,F=a.selectedEntry?.projectId?a.projectNameById.get(a.selectedEntry.projectId)??a.selectedEntry.projectId:null,P=a.effectiveProjectId?t&&a.scopeMode==="project"?"Clear history for this project?":`Clear history for ${a.projectNameById.get(a.effectiveProjectId)??a.effectiveProjectId}?`:"Clear all activity history?";return c("div",{className:"ds-history-shell","data-testid":"ds-history-view",children:[r("style",{children:Gr}),a.historyEnabled?null:r(Kr,{onOpenSettings:i}),r(Yr,{search:a.searchInput,onSearchChange:a.setSearchInput,typeFilter:a.typeFilter,onTypeFilterChange:a.setTypeFilter,sourceFilter:a.sourceFilter,onSourceFilterChange:a.setSourceFilter,starredOnly:a.starredOnly,onStarredToggle:()=>a.setStarredOnly(E=>!E),projectId:t,scopeMode:a.scopeMode,onScopeModeChange:a.setScopeMode,selectedProjectFilter:a.selectedProjectFilter,onSelectedProjectFilterChange:a.setSelectedProjectFilter,effectiveProjectId:a.effectiveProjectId,projects:a.projects,total:a.total,onRequestClear:()=>{I(!1),x(!0)}}),v?r(qr,{heading:P,includeStarred:w,clearing:a.clearing,onIncludeStarredChange:I,onCancel:()=>x(!1),onConfirm:()=>void H()}):null,_?r(Zr,{storageAvailable:a.storageAvailable,error:a.error,loading:a.loading,hasActiveFilters:a.hasActiveFilters,onRetry:()=>void a.fetchEntries(),onResetFilters:a.resetFilters}):c("div",{className:"ds-history-split",children:[r(Jr,{entries:a.entries,selectedId:a.selectedEntry?.id??null,projectNameById:a.projectNameById,scopeMode:a.scopeMode,hasMore:a.hasMore,loadingMore:a.loadingMore,onSelect:T,onLoadMore:()=>void a.fetchEntries({offset:a.entries.length,append:!0})}),a.selectedEntry?r(On,{entry:a.selectedEntry,projectName:F,showDiff:S,onToggleDiff:()=>p(E=>l!==null&&E!==l?l:null),onCopyText:(E,U)=>void O(E,U),onLoadIntoStudio:o,onInsertIntoComposer:n,onToggleStar:E=>void a.toggleStar(E),onDelete:E=>void a.deleteEntry(E),onOpenThread:typeof d?.toThread=="function"?E=>d.toThread(E):void 0,onStatusNotice:s,copiedTarget:A}):null]})]})}var Un="zcc:draft-studio:studio-draft:v1";function Dt(e){return e?`${Un}:project:${e}`:Un}var ne=[{id:"standard",label:"Standard",desc:"Fix grammar & clarity while keeping your natural tone and length."},{id:"grammar",label:"Grammar only",desc:"Fix only grammar, spelling, and punctuation without rewording or changing tone."},{id:"casual",label:"Casual",desc:"Relaxed, everyday phrasing \u2014 natural without sounding stiff."},{id:"conversational",label:"Conversational",desc:"Warm, natural, and easy to read \u2014 like speaking clearly."},{id:"formal",label:"Professional",desc:"Polished, respectful phrasing for emails, PRs, or stakeholders."},{id:"technical",label:"Technical",desc:"Precise, unambiguous engineering phrasing without fluff."}],C={improve:"improve",executive:"executive",spec:"spec",custom:"custom",translate:"translate"},Le=new Set(Object.values(C)),Ee=[{id:C.improve,title:"Improve writing",icon:"\u2728",desc:"Fix grammar, phrasing & punctuation without extending length.",tone:"standard"},{id:C.executive,title:"Summarize",icon:"\u26A1",desc:"Condense into punchy bullet points.",instruction:"Summarize the core request into crisp, high-level executive bullet points.",tone:"formal"},{id:C.spec,title:"Create a technical spec",icon:"\u{1F4D0}",desc:"Format with Goals, Context, Steps.",instruction:"Transform into a structured technical spec with ## Goal, ## Architecture, and ## Implementation Steps.",tone:"technical"}];function kt(e,t){switch(e){case C.improve:return t?"Improving...":"Improve text";case C.executive:return t?"Summarizing...":"Summarize";case C.spec:return t?"Creating spec...":"Create spec";case C.custom:return t?"Running...":"Run instructions";case C.translate:return t?"Translating...":"Translate";default:return t?"Transforming...":"Transform text"}}function Nt(e,t,o){switch(e){case C.improve:return`\u2B07 Improve writing \xB7 ${t}`;case C.translate:return`\u2B07 Translate \xB7 ${le(o)?.label??o}`;case C.custom:return"\u2B07 Custom instructions";default:return`\u2B07 ${Ee.find(n=>n.id===e)?.title??"Refine pipeline"}`}}var Vn={system:"Host STT",openai:"OpenAI","google-gemini":"Google Gemini","local-whisper":"Local Whisper"};function oe(e){return e==="openai"||e==="google-gemini"}var Mt=[{id:"google-gemini",label:"Google Gemini"},{id:"local-whisper",label:"Local Whisper (on this device)"},{id:"openai",label:"OpenAI (Whisper)"},{id:"system",label:"System (Zana Voice)"}],zn=[{id:"assistant",displayName:"Zana Assistant",models:[{id:"assistant",key:"assistant",label:"Default Assistant (Host Agent)",providerId:"assistant"}]}],_t=[1500,3e3];var it="::";function Oe(e,t){return`${e}${it}${t}`}function Lt(e){let t=e.trim(),o=t?t.split(/\s+/).length:0;return`${o} ${o===1?"word":"words"}`}function Ot(e){let t=Math.floor(e/60),o=Math.floor(e%60);return`${t}:${String(o).padStart(2,"0")}`}var Ht={inputText:"",outputText:"",historyEntryId:null,resultHistoryEntryId:null,selectedProviderId:"assistant",selectedModelId:"assistant",userManuallySelected:!1,sttProvider:"system",sttModel:"",selectedPresetId:C.improve,selectedToneId:"standard",targetLanguage:be,customPrompt:""};function $n(e){return typeof e=="string"&&e.trim()?e.trim():null}function Qr(e){let t=C.improve,o="standard";return e.selectedPresetId==="polish"?t=C.improve:e.selectedPresetId==="chat"?(t=C.improve,o="conversational"):typeof e.selectedPresetId=="string"&&Le.has(e.selectedPresetId)&&(t=e.selectedPresetId),typeof e.selectedToneId=="string"&&ne.some(n=>n.id===e.selectedToneId)&&(o=e.selectedToneId),{selectedPresetId:t,selectedToneId:o}}function Bn(e){if(!e)return Ht;let t=JSON.parse(e),o=typeof t.inputText=="string"?t.inputText:"",n=typeof t.outputText=="string"?t.outputText:"",i=$n(t.historyEntryId),s=o.trim()?i:null,d=n.trim()?t.resultHistoryEntryId!==void 0?$n(t.resultHistoryEntryId):i:null,{selectedPresetId:a,selectedToneId:l}=Qr(t);return{inputText:o,outputText:n,historyEntryId:s,resultHistoryEntryId:d,selectedProviderId:typeof t.selectedProviderId=="string"&&t.selectedProviderId||"assistant",selectedModelId:typeof t.selectedModelId=="string"&&t.selectedModelId||"assistant",userManuallySelected:t.userManuallySelected===!0,sttProvider:typeof t.sttProvider=="string"&&t.sttProvider||"system",sttModel:typeof t.sttModel=="string"?t.sttModel:"",selectedPresetId:a,selectedToneId:l,targetLanguage:le(t.targetLanguage)?.code??be,customPrompt:typeof t.customPrompt=="string"?t.customPrompt:""}}function ei(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Zm7 13 1.1 2.9L23 19l-2.9 1.1L19 23l-1.1-2.9L15 19l2.9-1.1L19 15Z"})})}function st(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"})})}function Gn(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2"})})}function ti(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M19 11h-2a5 5 0 0 1-.82 2.75l1.46 1.46A6.96 6.96 0 0 0 19 11Zm-4 .17V5a3 3 0 0 0-5.88-.82L15 10.06v1.11ZM4.27 3 3 4.27l6 6V11a3 3 0 0 0 4.44 2.63l1.64 1.64A4.96 4.96 0 0 1 12 16a5 5 0 0 1-5-5H5a7 7 0 0 0 6 6.92V21h2v-3.08a6.9 6.9 0 0 0 3.44-1.3l3.29 3.29L21 18.64 4.27 3Z"})})}function Wn({showProjectBadge:e}){return c($,{children:[c("span",{className:"ds-header-title",children:[r("span",{className:"ds-header-title-mark","aria-hidden":"true",children:r(ei,{})}),r("span",{children:"Draft Studio"})]}),e?r("span",{className:"ds-badge ds-badge-project",children:"Project"}):null]})}function Yn({projectId:e,settingsOpen:t,activeTab:o,headerActions:n,onSelectTab:i,onToggleSettings:s}){return c("header",{className:"ds-header",children:[c("div",{className:"ds-header-left",children:[r(Wn,{showProjectBadge:!!e}),r("span",{className:"ds-header-divider","aria-hidden":"true"}),c("nav",{className:"ds-header-nav",role:"tablist","aria-label":"Draft Studio views",children:[r("button",{type:"button",role:"tab","aria-selected":!t&&o==="studio",className:`ds-header-tab ${!t&&o==="studio"?"active":""}`,onClick:()=>i("studio"),children:"Studio"}),r("button",{type:"button",role:"tab","aria-selected":!t&&o==="history",className:`ds-header-tab ${!t&&o==="history"?"active":""}`,onClick:()=>i("history"),children:"History"})]})]}),c("div",{className:"ds-header-actions",children:[r("button",{type:"button",className:"ds-btn ds-btn-ghost","aria-pressed":t,onClick:s,children:"Settings"}),n]})]})}function Kn({onCancel:e,onConfirm:t}){return c("div",{className:"ds-overwrite-banner",role:"alertdialog","aria-label":"Confirm overwrite studio draft",children:[r("span",{children:"Replace your current Studio draft with this history entry?"}),c("div",{className:"ds-overwrite-actions",children:[r("button",{type:"button",className:"ds-btn",onClick:e,children:"Cancel"}),r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:t,children:"Replace Draft"})]})]})}function qn({pluginId:e,headerActions:t,reenablingProjectTab:o,reenableError:n,onReenable:i}){return c("div",{className:"ds-container",children:[r("style",{children:_e}),c("header",{className:"ds-header",children:[r("div",{className:"ds-header-left",children:r(Wn,{showProjectBadge:!0})}),t?r("div",{className:"ds-header-actions",children:t}):null]}),r("div",{className:"ds-empty-state","data-testid":"ds-project-hidden-notice",children:c("div",{className:"ds-empty-card",children:[r("div",{className:"ds-empty-icon",children:r(ti,{})}),r("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is hidden in projects"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:"You disabled the project tab in Draft Studio plugin settings. Re-enable it anytime to use project-scoped drafts here."}),n?r("div",{role:"alert",style:{fontSize:11,color:"var(--ds-danger)"},children:n}):null,e?r("button",{type:"button",className:"ds-btn ds-btn-primary",disabled:o,onClick:i,children:o?"Enabling\u2026":"Enable Draft Studio in Projects"}):null]})})]})}function ni(e,t){return e==="system"?"Uses host Zana voice transcription without an API key.":e==="local-whisper"?"Transcribes on this device. Manage runtime and models in Settings.":t?`Using direct ${e==="openai"?"OpenAI Whisper":"Google Gemini"}.`:"Requires an API key in Zana Settings."}function oi({sttProvider:e,sttModel:t,sttKeyConfigured:o,visibleSttOptions:n,isCurrentSttAvailable:i,isStarting:s,isRecording:d,isTranscribing:a,recordingSeconds:l,audioLevel:u,onToggleDictation:p,onSttProviderChange:m,onSttModelChange:f}){let b=Vn[e]??e,v=a?"Transcribing\u2026":s?"Starting\u2026":d?Ot(l):b;return c("div",{className:"ds-ins-section",children:[c("div",{className:"ds-ins-label-row",children:[r("span",{className:"ds-ins-label",children:"Voice dictation"}),r("span",{className:"ds-ins-substatus",children:v})]}),c("div",{className:"ds-voice-card",children:[c("button",{type:"button",className:`ds-mic-trigger ${d?"live":""}`,onClick:p,disabled:a||s,"aria-label":a?"Transcribing audio":s?"Starting dictation":d?"Stop dictation":"Start dictation",title:a?"Transcribing...":s?"Starting...":d?"Stop dictation":`Dictate (${b})`,children:[a||s?r("span",{className:"ds-spin","aria-hidden":"true",children:"\u25CC"}):d?r(Gn,{}):r(st,{}),r("span",{children:a?"Transcribing\u2026":s?"Starting\u2026":d?"Stop dictation":"Start dictation"})]}),d?c("div",{className:"ds-recline","aria-live":"polite",children:[r("span",{children:Ot(l)}),r("div",{className:"ds-meter-bar",children:r("div",{className:"ds-meter-fill",style:{width:`${Math.min(100,(u??.1)*100)}%`}})}),c("span",{children:["Listening \u2014 ",b]})]}):a?r("div",{className:"ds-transcribing-line","aria-live":"polite",children:c("span",{children:["Transcribing audio with ",b,"..."]})}):null,c("div",{className:"ds-field-group",children:[r("label",{htmlFor:"ds-stt-provider-select",className:"ds-field-label",children:"Speech Provider"}),c("select",{id:"ds-stt-provider-select",className:"ds-select","aria-label":"Speech-to-text provider",value:i?e:"",onChange:w=>m(w.target.value),disabled:s||d||a,children:[i?null:r("option",{value:"",disabled:!0,hidden:!0,children:`${b} (Not configured)`}),n.map(w=>r("option",{value:w.id,children:w.label},w.id))]})]}),oe(e)&&i?c("div",{className:"ds-field-group",children:[r("label",{htmlFor:"ds-stt-model-input",className:"ds-field-label",children:"Speech Model (Optional)"}),r("input",{id:"ds-stt-model-input",className:"ds-select","aria-label":"Speech-to-text model",placeholder:"Provider default",value:t,onChange:w=>f(w.target.value),disabled:s||d||a})]}):null,r("div",{className:"ds-popover-hint",children:ni(e,o)})]})]})}function ri({selectedPresetId:e,isRefining:t,onSelectPreset:o}){return c("div",{className:"ds-ins-section",children:[r("span",{className:"ds-ins-label",id:"ds-transform-label",children:"Transform"}),c("div",{className:"ds-preset-list",role:"radiogroup","aria-labelledby":"ds-transform-label",children:[Ee.map(n=>c("button",{type:"button",role:"radio","aria-checked":e===n.id,className:`ds-preset-card${e===n.id?" active":""}`,onClick:()=>o(n.id),disabled:t,children:[r("span",{className:"ds-preset-icon","aria-hidden":"true",children:n.icon}),c("span",{children:[r("div",{className:"ds-preset-title",children:n.title}),r("div",{className:"ds-preset-desc",children:n.desc})]})]},n.id)),c("button",{type:"button",role:"radio","aria-checked":e===C.translate,className:`ds-preset-card${e===C.translate?" active":""}`,onClick:()=>o(C.translate),disabled:t,children:[r("span",{className:"ds-preset-icon","aria-hidden":"true",children:"\u{1F310}"}),c("span",{children:[r("div",{className:"ds-preset-title",children:"Translate"}),r("div",{className:"ds-preset-desc",children:"Translate draft into another language."})]})]}),c("button",{type:"button",role:"radio","aria-checked":e===C.custom,className:`ds-preset-card${e===C.custom?" active":""}`,onClick:()=>o(C.custom),disabled:t,children:[r("span",{className:"ds-preset-icon","aria-hidden":"true",children:"\u2318"}),c("span",{children:[r("div",{className:"ds-preset-title",children:"Custom instructions"}),r("div",{className:"ds-preset-desc",children:"Describe any rewrite rule."})]})]})]})]})}function ii({selectedPresetId:e,selectedToneId:t,targetLanguage:o,customPrompt:n,customPromptInputRef:i,isRefining:s,onSelectTone:d,onTargetLanguageChange:a,onCustomPromptChange:l}){return e===C.improve?c("div",{className:"ds-ins-section",children:[r("span",{className:"ds-ins-label",id:"ds-tone-label",children:"Tone"}),r("div",{className:"ds-tone-grid",role:"radiogroup","aria-labelledby":"ds-tone-label",children:ne.map(u=>r("button",{type:"button",role:"radio","aria-checked":t===u.id,className:`ds-tone-chip${t===u.id?" active":""}`,onClick:()=>d(u.id),disabled:s,title:u.desc,children:u.label},u.id))})]}):e===C.translate?c("div",{className:"ds-ins-section",children:[r("label",{htmlFor:"ds-translate-lang-select",className:"ds-ins-label",children:"Target language"}),r("select",{id:"ds-translate-lang-select",className:"ds-select","aria-label":"Target language",value:o,onChange:u=>a(u.target.value),disabled:s,children:Rt.map(u=>r("option",{value:u.code,children:u.label},u.code))})]}):e===C.custom?c("div",{className:"ds-ins-section",children:[r("label",{htmlFor:"ds-custom-prompt-input",className:"ds-ins-label",children:"Instructions"}),r("textarea",{id:"ds-custom-prompt-input",ref:i,rows:3,className:"ds-custom-prompt-input","aria-label":"Custom instructions",placeholder:"Describe how to transform this draft...",value:n,onChange:u=>l(u.target.value),disabled:s})]}):null}function si({providerOptions:e,selectedGroupedModelValue:t,hasAnyModels:o,isRefining:n,isLoadingModels:i,lastUsedModel:s,autoCleanupEnabled:d,activeModelSummary:a,onModelChange:l,onRefreshModels:u,onToggleAutoCleanup:p}){return c("div",{className:"ds-ins-section",children:[r("label",{htmlFor:"ds-model-select",className:"ds-ins-label",children:"Model"}),c("div",{className:"ds-model-row",title:s?`Last refined: ${s}`:void 0,children:[r("select",{id:"ds-model-select",className:"ds-select","aria-label":"Refinement model",value:t,onChange:m=>l(m.target.value),disabled:n||!o,children:o?e.filter(m=>m.models.length>0).map(m=>r("optgroup",{label:`${m.displayName}${m.isComposerMatch?" \u2605":""}`,children:m.models.map(f=>c("option",{value:Oe(m.id,f.key||f.id),children:[f.label,f.isComposerMatch?" \u2605":""]},Oe(m.id,f.key||f.id)))},m.id)):r("option",{value:"",children:"No models available"})}),r("button",{type:"button",className:"ds-refresh-btn",onClick:u,disabled:i||n,"aria-label":"Refresh models",title:i?"Refreshing models...":"Refresh models",children:i?"\u2026":"\u21BB"})]}),c("label",{className:"ds-autoclean-toggle",children:[r("input",{type:"checkbox","aria-label":"Auto-cleanup mic dictations",checked:d,onChange:m=>p(m.target.checked)}),r("span",{children:d&&a?`Auto-cleanup mic dictations (${a})`:"Auto-cleanup mic dictations"})]})]})}function Zn(e){return c("aside",{className:"ds-inspector","aria-label":"Studio Controls",children:[c("div",{className:"ds-inspector-scroll",children:[r(oi,{sttProvider:e.sttProvider,sttModel:e.sttModel,sttKeyConfigured:e.sttKeyConfigured,visibleSttOptions:e.visibleSttOptions,isCurrentSttAvailable:e.isCurrentSttAvailable,isStarting:e.isStarting,isRecording:e.isRecording,isTranscribing:e.isTranscribing,recordingSeconds:e.recordingSeconds,audioLevel:e.audioLevel,onToggleDictation:e.onToggleDictation,onSttProviderChange:e.onSttProviderChange,onSttModelChange:e.onSttModelChange}),r(ri,{selectedPresetId:e.selectedPresetId,isRefining:e.isRefining,onSelectPreset:e.onSelectPreset}),r(ii,{selectedPresetId:e.selectedPresetId,selectedToneId:e.selectedToneId,targetLanguage:e.targetLanguage,customPrompt:e.customPrompt,customPromptInputRef:e.customPromptInputRef,isRefining:e.isRefining,onSelectTone:e.onSelectTone,onTargetLanguageChange:e.onTargetLanguageChange,onCustomPromptChange:e.onCustomPromptChange}),r(si,{providerOptions:e.providerOptions,selectedGroupedModelValue:e.selectedGroupedModelValue,hasAnyModels:e.hasAnyModels,isRefining:e.isRefining,isLoadingModels:e.isLoadingModels,lastUsedModel:e.lastUsedModel,autoCleanupEnabled:e.autoCleanupEnabled,activeModelSummary:e.activeModelSummary,onModelChange:e.onModelChange,onRefreshModels:e.onRefreshModels,onToggleAutoCleanup:e.onToggleAutoCleanup})]}),c("div",{className:"ds-inspector-foot",children:[c("button",{type:"button",className:`ds-btn ds-btn-primary ds-run-btn${e.isRefining?" is-loading":""}`,onClick:e.onRefine,disabled:!e.canRefine,"aria-busy":e.isRefining||void 0,title:e.selectedPresetId===C.translate?"Translate draft into the selected language":"Transform draft (Ctrl+Enter)",children:[e.isRefining?r("span",{className:"ds-run-spinner","aria-hidden":"true"}):null,r("span",{children:kt(e.selectedPresetId,e.isRefining)}),e.isRefining?null:r("kbd",{className:"ds-kbd",children:"Ctrl \u21B5"})]}),r("button",{type:"button",className:"ds-btn ds-btn-insert",onClick:e.onInsertIntoComposer,disabled:!e.hasInputOrOutput,title:"Append current text directly into Zana Composer",children:e.hasOutput?"Insert result into composer":"Insert draft into composer"})]})]})}function Xn({dictationError:e,showMissingKeyBanner:t,modelErrorMessage:o,sttProvider:n,onSwitchToSystemStt:i}){return!e&&!t&&!o?null:c("div",{className:"ds-banner-stack",children:[e?c("div",{className:"ds-banner ds-banner-error",role:"alert",children:[r("span",{children:e}),oe(n)?r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:i,children:"Switch to System (Zana Voice)"}):null]}):null,t?c("div",{className:"ds-banner ds-banner-warn",role:"status",children:[c("span",{children:["API key required for direct ",n==="openai"?"OpenAI Whisper":"Google Gemini"," speech-to-text. Add it in Zana Settings or switch to Zana Voice."]}),r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:i,children:"Switch to System (Zana Voice)"})]}):null,o?r("div",{className:"ds-banner ds-banner-warn",role:"status",children:r("span",{children:o})}):null]})}function jt({insertNotice:e,statusNotice:t,idleText:o="Ready",className:n="ds-panel-foot"}){return c("footer",{className:n,children:[r("span",{className:"ds-foot-status",children:e?r("span",{className:"ds-notice-success",role:"status",children:e}):t?r("span",{className:"ds-notice",role:"status",children:t}):o}),r("span",{className:"ds-foot-hint",children:"Right-click selection to copy"})]})}function Jn({inputText:e,isCopiedInput:t,onChange:o,onPaste:n,onCopy:i,onClear:s,onContextMenu:d}){let a=M(()=>Lt(e),[e]);return c("section",{className:"ds-panel ds-panel-draft","aria-labelledby":"ds-draft-heading",children:[c("div",{className:"ds-panel-head",children:[c("div",{className:"ds-panel-title-group",children:[r("span",{className:"ds-panel-dot","aria-hidden":"true"}),r("h2",{id:"ds-draft-heading",className:"ds-pane-title",children:"Draft"}),r("span",{className:"ds-word-pill",children:a})]}),c("div",{className:"ds-pane-actions",children:[r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:n,title:"Paste from clipboard into draft","aria-label":"Paste into input draft",children:"Paste"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:i,disabled:!e,title:"Copy draft","aria-label":"Copy raw input",children:t?"Copied":"Copy"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Clear draft","aria-label":"Clear draft",children:"Clear"})]})]}),r("textarea",{className:"ds-textarea ds-draft-textarea",placeholder:"Type, paste, or dictate from the panel on the right...",value:e,onChange:l=>o(l.target.value),onContextMenu:d,"aria-label":"Raw Input Text"})]})}function ai({diffTokens:e,onContextMenu:t}){return r("div",{className:"ds-output-view","aria-label":"Refined output diff",onContextMenu:t,children:e.map((o,n)=>r("span",{className:o.type==="added"?"ds-diff-added":o.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:o.text},n))})}function di({outputText:e,wordCount:t,showDiff:o,isCopiedOutput:n,onSetShowDiff:i,onReplaceInput:s,onCopy:d,onClear:a}){return c("div",{className:"ds-panel-head",children:[c("div",{className:"ds-panel-title-group",children:[r("span",{className:"ds-panel-dot","aria-hidden":"true"}),r("h2",{id:"ds-result-heading",className:"ds-pane-title",children:"Result"}),r("span",{className:"ds-word-pill",children:t})]}),c("div",{className:"ds-pane-actions",children:[c("span",{className:"ds-seg",role:"group","aria-label":"Result view",children:[r("button",{type:"button","aria-pressed":!o,onClick:()=>i(!1),children:"Clean"}),r("button",{type:"button","aria-pressed":o,disabled:!e,onClick:()=>i(!0),children:"Changes"})]}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Move result into draft for another pass",children:"Use as draft"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Copy result","aria-label":"Copy refined output",children:n?"Copied":"Copy"}),e?r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:a,title:"Clear result","aria-label":"Clear result",children:"Clear"}):null]})]})}function Qn({outputText:e,showDiff:t,diffTokens:o,isCopiedOutput:n,insertNotice:i,statusNotice:s,lastUsedModel:d,onSetShowDiff:a,onReplaceInput:l,onCopy:u,onClear:p,onChange:m,onContextMenu:f}){let b=M(()=>Lt(e),[e]);return c("section",{className:"ds-panel ds-panel-result","aria-labelledby":"ds-result-heading",children:[r(di,{outputText:e,wordCount:b,showDiff:t,isCopiedOutput:n,onSetShowDiff:a,onReplaceInput:l,onCopy:u,onClear:p}),t&&e?r(ai,{diffTokens:o,onContextMenu:f}):r("textarea",{className:"ds-textarea ds-result-textarea",placeholder:"Your improved, structured, or translated text will appear here...",value:e,onChange:v=>m(v.target.value),onContextMenu:f,"aria-label":"Refined output"}),r(jt,{insertNotice:i,statusNotice:s,idleText:d?`Last refined \xB7 ${d}`:"Ready"})]})}var li=500,ci=5e3;function Ft(e){return e>=1e3**3?`${(e/1e3**3).toFixed(1)} GB`:`${Math.round(e/1e3**2)} MB`}function ui(e){return e.runtime.status==="installing"||e.server.state==="starting"||e.models.some(t=>t.status==="downloading")}function pi(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function mi(e){let[t,o]=g(null),[n,i]=g(null),[s,d]=g(null),a=y(!0),l=h(f=>{if(a.current){if(!pi(f)){i("Local Whisper returned an unexpected response.");return}f.state&&o(f.state),i(f.ok?null:f.message)}},[]),u=h(()=>e.call(Q.state).then(l,()=>a.current&&i("Could not load Local Whisper status.")),[e,l]),p=h(async(f,b,v)=>{d(f);try{l(await e.call(b,v))}catch{a.current&&i("Local Whisper request failed. Try again.")}finally{a.current&&d(null)}},[e,l]);R(()=>(a.current=!0,u(),()=>{a.current=!1}),[u]);let m=t?ui(t):!1;return R(()=>{let f=setInterval(()=>void u(),m?li:ci);return()=>clearInterval(f)},[m,u]),{state:t,error:n,pending:s,run:p}}function Ut({tone:e}){return r("span",{"aria-hidden":"true",style:{width:9,height:9,borderRadius:"50%",marginTop:4,flex:"none",background:{ok:"var(--ds-success)",warn:"var(--ds-warn)",err:"var(--ds-danger)",busy:"var(--ds-accent)",idle:"var(--ds-text-muted)"}[e]}})}function eo({value:e,label:t}){let o=Math.round(e*100);return r("div",{role:"progressbar","aria-label":t,"aria-valuenow":o,"aria-valuemin":0,"aria-valuemax":100,style:{height:5,minWidth:80,background:"var(--ds-bg-hover)",borderRadius:3,overflow:"hidden"},children:r("div",{style:{width:`${o}%`,height:"100%",background:"var(--ds-accent)"}})})}var at={display:"flex",gap:10,alignItems:"flex-start",padding:"10px 12px",borderRadius:6,border:"1px solid var(--ds-border)"},ce={color:"var(--ds-text-muted)",fontSize:11};function fi(e){let{runtime:t,server:o,activeModelId:n}=e;return t.status==="not-installed"?{tone:"idle",title:"Runtime not installed",detail:`whisper.cpp ${t.version} \xB7 requires ${t.requirements.join(", ")||"no extra components"}`,action:{label:"Install runtime",method:Q.installRuntime,primary:!0}}:t.status==="installing"?{tone:"busy",title:`Installing runtime\u2026 ${Math.round((t.progress??0)*100)}%`,detail:"Verifying the download as it arrives.",action:{label:"Cancel",method:Q.cancelRuntimeInstall}}:o.state==="running"?{tone:"ok",title:"Running",detail:`Model ${o.modelId} \xB7 on this device (127.0.0.1) \xB7 managed by Draft Studio`,action:{label:"Stop",method:Q.stop}}:o.state==="starting"?{tone:"busy",title:"Starting\u2026",detail:`Loading model ${o.modelId}.`}:o.state==="crashed"?{tone:"err",title:"Stopped unexpectedly",detail:`Exit code ${o.exitCode??"unknown"}. Logs contain no audio or transcripts.`,action:{label:"Restart",method:Q.start,primary:!0}}:n?{tone:"warn",title:"Stopped",detail:"Starts automatically when you dictate.",action:{label:"Start",method:Q.start}}:{tone:"warn",title:"Runtime installed",detail:"Download a model below and choose Use to start."}}function gi({model:e,state:t,pending:o,onRun:n}){let i=t.activeModelId===e.id,s=t.runtime.status==="installed"&&!i,d=p=>`${p}:${e.id}`,a={modelId:e.id},l=null,u;return e.status==="downloading"?(l=c($,{children:[r(eo,{value:e.progress??0,label:`Downloading ${e.label}`}),c("span",{style:ce,children:[Math.round((e.progress??0)*100),"% of ",Ft(e.sizeBytes)]})]}),u=r("button",{type:"button",className:"ds-btn",onClick:()=>n(d("cancel"),Q.cancelModelDownload,a),children:"Cancel"})):e.status==="available"?u=c("button",{type:"button",className:"ds-btn",disabled:o===d("download"),onClick:()=>n(d("download"),Q.downloadModel,a),children:["Download ",Ft(e.sizeBytes)]}):(l=i?r("span",{className:"ds-tag",children:"Active"}):o===d("use")?r("span",{className:"ds-tag",children:"Loading\u2026"}):r("span",{className:"ds-tag",children:"Installed"}),u=c($,{children:[s&&r("button",{type:"button",className:"ds-btn",disabled:o!==null,onClick:()=>n(d("use"),Q.selectModel,a),children:"Use"}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:i||o!==null,title:i?"Choose another model before removing this one":void 0,"aria-label":`Remove ${e.label}`,onClick:()=>n(d("remove"),Q.removeModel,a),children:"Remove"})]})),c("tr",{style:i?{background:"color-mix(in srgb, var(--ds-accent) 10%, transparent)"}:void 0,children:[c("td",{style:{padding:"8px 6px"},children:[r("strong",{children:e.label})," ",e.recommended&&r("span",{className:"ds-tag",children:"Recommended"})]}),c("td",{style:{padding:"8px 6px",...ce},children:[Ft(e.sizeBytes)," disk",e.memoryEstimate?c($,{children:[r("br",{}),e.memoryEstimate," RAM"]}):null]}),r("td",{style:{padding:"8px 6px"},children:r("div",{style:{display:"flex",flexDirection:"column",gap:4},children:l})}),r("td",{style:{padding:"8px 6px",textAlign:"right",whiteSpace:"nowrap"},children:r("div",{style:{display:"inline-flex",gap:6},children:u})})]})}function bi(e,t){let o=e==="local-whisper";return o&&t==="none"?{offline:!0,text:"Audio and text stay on this device."}:o?{offline:!1,text:"Audio stays on this device. Cleanup sends the transcript to your selected cleanup model."}:{offline:!1,text:"Audio leaves this device for transcription."}}function to({rpc:e,sttProvider:t,llmProvider:o,onApplyPreset:n,onReadyChange:i}){let{state:s,error:d,pending:a,run:l}=mi(e),u=bi(t,o),p=!!(s?.platform.supported&&s.runtime.status==="installed"&&s.activeModelId!==null),m=y(null),f=y(i);return f.current=i,R(()=>{s&&(m.current!==null&&m.current!==p&&f.current?.(p),m.current=p)},[s,p]),c("section",{className:"ds-pane",style:{flex:"none"},"aria-labelledby":"ds-lw-title",children:[c("div",{className:"ds-pane-header",children:[r("h2",{id:"ds-lw-title",className:"ds-pane-title",style:{margin:0},children:"Local Whisper"}),r("span",{className:"ds-tag",children:s?s.platform.supported?p?"Ready":"Not set up":"Unavailable":"Loading\u2026"})]}),c("div",{style:{display:"flex",flexDirection:"column",gap:14,padding:14},children:[r("p",{style:{...ce,margin:0},children:"Transcribe on this device. Audio is never sent anywhere when Local Whisper is the speech provider."}),(d||s?.lastError)&&r("div",{role:"alert",style:{...at,borderColor:"var(--ds-danger)",color:"var(--ds-danger)",fontSize:12},children:d??s?.lastError?.message}),s&&!s.platform.supported&&c("div",{style:at,children:[r(Ut,{tone:"err"}),c("div",{children:[r("strong",{children:"Not available on this computer"}),r("div",{style:ce,children:s.platform.message})]})]}),s?.platform.supported&&r(vi,{state:s,pending:a,onRun:l}),s?.platform.supported&&c("div",{children:[c("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"baseline"},children:[r("span",{className:"ds-field-label",children:"Models \xB7 multilingual"}),r("span",{style:ce,children:"Stored in this computer's app data"})]}),c("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:12},children:[r("thead",{children:r("tr",{children:["Model","Size","Status",""].map(b=>r("th",{style:{textAlign:"left",...ce,fontWeight:600,padding:"4px 6px"},children:b},b))})}),r("tbody",{children:s.models.map(b=>r(gi,{model:b,state:s,pending:a,onRun:l},b.id))})]})]}),c("div",{style:at,children:[r(Ut,{tone:u.offline?"ok":"warn"}),c("div",{style:{flex:1},children:[r("strong",{children:u.offline?"Fully offline":"Not fully offline"}),r("div",{style:ce,children:u.text})]}),!u.offline&&r("button",{type:"button",className:"ds-btn",onClick:()=>n({sttProvider:"local-whisper",llmProvider:"none"}),children:"Use offline preset"})]})]})]})}function vi({state:e,pending:t,onRun:o}){let n=fi(e);return c("div",{style:at,"aria-live":"polite",children:[r(Ut,{tone:n.tone}),c("div",{style:{flex:1,minWidth:0},children:[r("strong",{children:n.title}),r("div",{style:ce,children:n.detail}),e.runtime.status==="installing"&&r("div",{style:{marginTop:6},children:r(eo,{value:e.runtime.progress??0,label:"Installing runtime"})})]}),n.action&&r("button",{type:"button",className:n.action.primary?"ds-btn ds-btn-primary":"ds-btn",disabled:t==="runtime",onClick:()=>o("runtime",n.action.method),children:n.action.label})]})}function hi({statusMessage:e}){return c("div",{className:"ds-vis-header",children:[c("div",{children:[r("h3",{id:"ds-visibility-heading",className:"ds-vis-title",children:"Where Draft Studio Appears"}),r("p",{className:"ds-vis-subtitle",children:"Control whether Draft Studio appears inside Projects and in chat composers."})]}),r("div",{className:"ds-vis-status-slot",children:e?r("span",{role:"status",className:"ds-vis-status",children:e}):null})]})}function no({labelId:e,title:t,helpText:o,checked:n,disabled:i,onToggle:s}){return c("div",{className:"ds-toggle-card",children:[c("div",{className:"ds-toggle-copy",children:[r("span",{id:e,className:"ds-toggle-title",children:t}),r("small",{className:"ds-vis-help",children:o})]}),r("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":n,"aria-labelledby":e,disabled:i,onClick:s})]})}function dt(e){ee();let t=Re(),[o,n]=g(!1),[i,s]=g(null),[d,a]=g(null),l=async u=>{n(!0),a(null),s("Saving\u2026");try{await qe(we,u),s("Saved")}catch(p){s(null),a(p instanceof Error?p.message:"Could not update visibility settings.")}finally{n(!1)}};return c("section",{className:"ds-vis-section","aria-labelledby":"ds-visibility-heading",children:[r(hi,{statusMessage:i}),d?r("div",{role:"alert",className:"ds-vis-error",children:d}):null,c("div",{className:"ds-vis-controls",children:[r(no,{labelId:"ds-vis-projects-label",title:"Draft Studio tab in projects",helpText:"Display a dedicated Draft Studio tab inside each project with project-scoped drafts.",checked:t.showInProjects,disabled:o,onToggle:()=>void l({showInProjects:!t.showInProjects})}),r(no,{labelId:"ds-vis-mic-label",title:"Composer mic button",helpText:"Show the voice dictation mic button inside chat composers.",checked:t.composerMicEnabled,disabled:o,onToggle:()=>void l({composerMicEnabled:!t.composerMicEnabled})})]}),c("p",{className:"ds-vis-note",children:["Tip: You can hide or reorder the global ",r("strong",{children:"Draft Studio"})," item in Zana\u2019s left sidebar using Zana\u2019s sidebar customize menu."]})]})}function Vt(e){if(typeof e!="string")return[];let t=new Set,o=/[,\n]/;for(let n of e.split(o)){let i=n.trim().slice(0,80);if(i&&t.add(i),t.size>=200)break}return[...t]}function oo(e,t){let o=Vt(t);if(o.length===0)return[...e];let n=new Set(e),i=[...e];for(let s of o){if(i.length>=200)break;n.has(s)||(n.add(s),i.push(s))}return i}function zt(e){return e.join(`
`)}var ro=[100,500,2e3,0],io=[30,90,365,0];function yi(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function so(e,t,o){let n=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;if(!Number.isFinite(n)||n<0)return t;let i=Math.round(n);return Math.min(o,i)}function xi(e){return so(e,500,5e4)}function Si(e){return so(e,90,3650)}function ao(e){let t=e??{};return{historyEnabled:yi(t.historyEnabled),historyMaxEntries:xi(t.historyMaxEntries),historyMaxDays:Si(t.historyMaxDays)}}function co(){if(!(typeof navigator>"u"))return navigator.mediaDevices}function wi(e){return e.replace(/^default\s*[-–:]\s*/i,"").trim()}function uo(e){let t=e instanceof Error?e.name:"";return t==="NotAllowedError"||t==="SecurityError"}function lo(e){let t=e.filter(a=>a.kind==="audioinput"),o=t.some(a=>!!a.label?.trim()),n=null,i=[],s=new Set,d=1;for(let a of t){let l=a.label?.trim()??"";if(a.deviceId===B){l&&(n=wi(l)||l);continue}!a.deviceId||s.has(a.deviceId)||(s.add(a.deviceId),i.push({deviceId:a.deviceId,label:l||`Microphone ${d}`,isDefault:!1}),d++)}return{devices:i,defaultDeviceLabel:n,labelsAvailable:o}}async function Ii(e){if(!e.getUserMedia||!e.enumerateDevices)return{ok:!1,permissionDenied:!1};try{return(await e.getUserMedia({audio:!0})).getTracks().forEach(o=>o.stop()),{ok:!0,rawDevices:await e.enumerateDevices()}}catch(t){return uo(t)?{ok:!1,permissionDenied:!0}:(console.warn("Draft Studio failed to refresh audio input devices",t),{ok:!1,permissionDenied:!1})}}async function po(e={}){let t=e.mediaDevices??co();if(!t?.enumerateDevices)return{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:!1,supported:!1,error:null};let o;try{o=await t.enumerateDevices()}catch(s){return console.warn("Draft Studio failed to enumerate audio input devices",s),{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:uo(s),supported:!0,error:"Could not list microphones. Using System default."}}let n=lo(o),i=!1;if(e.requestPermissionIfUnlabeled&&!n.labelsAvailable){let s=await Ii(t);s.ok?n=lo(s.rawDevices):i=s.permissionDenied}return{...n,permissionDenied:i,supported:!0,error:null}}function mo(e,t=co()){if(!t?.addEventListener||!t?.removeEventListener)return()=>{};let o=()=>e();return t.addEventListener("devicechange",o),()=>t.removeEventListener?.("devicechange",o)}function fo(){let[e,t]=g([]),[o,n]=g(null),[i,s]=g(!0),[d,a]=g(!1),[l,u]=g(null),[p,m]=g(!1),f=y(!0),b=y(0),v=h(async(x=!1)=>{let w=++b.current;f.current&&m(!0);try{let I=await po({requestPermissionIfUnlabeled:x});if(!f.current||b.current!==w)return;t(I.devices),n(I.defaultDeviceLabel),s(I.labelsAvailable),a(I.permissionDenied),u(I.error)}catch(I){if(console.warn("Draft Studio audio device lookup failed",I),!f.current||b.current!==w)return;t([]),u("Could not list microphones. Using System default.")}finally{f.current&&b.current===w&&m(!1)}},[]);return R(()=>{f.current=!0,v(!1);let x=mo(()=>{v(!1)});return()=>{f.current=!1,b.current++,x()}},[v]),{devices:e,defaultDeviceLabel:o,labelsAvailable:i,permissionDenied:d,error:l,isRefreshing:p,refresh:v}}var Pi={"Voice & transcription":[{key:"sttProvider",label:"Speech-to-text provider",options:["system","google-gemini","openai","local-whisper"],help:"Only configured speech providers are shown. Add API keys in Zana\u2019s Draft Studio plugin settings or set up Local Whisper below."},{key:"inputLanguage",label:"Input language",options:Je.map(e=>e.code),help:"Spoken language for transcription, or Detect automatically."},{key:"dictionary",label:"Personal dictionary",help:"Add specific names, acronyms, or technical terms to guarantee accurate spelling."}],"Draft Studio":[{key:"tone",label:"Cleanup tone",options:[...gn],help:"Fixes grammar and clarity in the original language without extending text length."},{key:"customPrompt",label:"Custom cleanup instructions",multiline:!0}],Connections:[]},Bt={sttProvider:"system",inputLanguage:"auto",tone:"standard"},go={...Object.fromEntries(Je.map(e=>[e.code,e.label])),standard:"Standard (Fix & clarify)",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom",system:"Zana voice",none:"Off",assistant:"Zana assistant",openai:"OpenAI",anthropic:"Anthropic",google:"Google AI","google-gemini":"Google Gemini","local-whisper":"Local Whisper (on this device)"};function Di(e,t,o){return e.error?{warn:!0,text:e.error}:e.permissionDenied?{warn:!0,text:"Microphone permission denied. Allow microphone access in system settings to see device names."}:t.micDeviceId!==B&&!o?{warn:!0,text:"Selected microphone is currently disconnected. Recording will fall back to System default until reconnected."}:!e.labelsAvailable&&e.devices.length>0?{warn:!1,text:"Device names are hidden until microphone access is granted. Click Refresh to detect names."}:t.micDeviceId===B?{warn:!1,text:"Uses your OS default input device. Saved selection applies to Draft Studio and Composer dictation."}:{warn:!1,text:`Using ${o?.label??(t.micLabel||t.micDeviceId)}. Saved until you choose another mic.`}}function ki({prefs:e,audio:t,onSelect:o}){let n=t.devices.find(l=>l.deviceId===e.micDeviceId),i=e.micDeviceId!==B&&!n,s=Di(t,e,n),d=t.defaultDeviceLabel?`System default (${t.defaultDeviceLabel})`:"System default",a=l=>{if(l===B){o(B,"");return}let u=t.devices.find(p=>p.deviceId===l);o(l,u?.label??e.micLabel)};return c("div",{className:"ds-settings-row",children:[c("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-mic-select",className:"ds-settings-row-label",children:"Input microphone"}),c("div",{className:"ds-audio-status",role:t.error?"alert":void 0,children:[r("span",{className:`ds-audio-dot ${s.warn?"warn":""}`,"aria-hidden":"true"}),r("span",{children:s.text})]})]}),r("div",{className:"ds-settings-row-control",children:c("div",{className:"ds-mic-row",children:[c("select",{id:"ds-mic-select","aria-label":"Input microphone",className:"ds-select",value:e.micDeviceId,onChange:l=>a(l.target.value),children:[r("option",{value:B,children:d}),t.devices.map(l=>r("option",{value:l.deviceId,children:l.label},l.deviceId)),i&&r("option",{value:e.micDeviceId,children:`${e.micLabel||e.micDeviceId} (Disconnected)`})]}),r("button",{type:"button",className:"ds-btn",onClick:()=>void t.refresh(!0),disabled:t.isRefreshing,"aria-label":"Refresh microphones",title:"Refresh connected audio input devices",children:t.isRefreshing?"Refreshing\u2026":"\u21BB Refresh"})]})})]})}function Ni({prefs:e,onToggle:t,onVolumeChange:o}){let n=()=>{e.soundCuesEnabled&&W("start",{enabled:!0,volume:e.soundCuesVolume})};return c($,{children:[c("div",{className:"ds-settings-row",children:[c("div",{className:"ds-settings-row-info",children:[r("span",{id:"ds-sound-cues-label",className:"ds-settings-row-label",children:"Sound cues & chimes"}),r("small",{className:"ds-settings-row-help",children:"Play a subtle chime when dictation starts, finishes, or encounters an error."})]}),r("div",{className:"ds-settings-row-control end",children:r("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e.soundCuesEnabled,"aria-labelledby":"ds-sound-cues-label",onClick:t})})]}),c("div",{className:"ds-settings-row",children:[c("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-chime-volume",className:"ds-settings-row-label",children:"Chime volume"}),r("small",{className:"ds-settings-row-help",children:"Adjust playback volume for start, stop, and error cues."})]}),r("div",{className:`ds-settings-row-control ${e.soundCuesEnabled?"":"disabled"}`,children:c("div",{className:"ds-volume-controls",children:[r("input",{id:"ds-chime-volume",type:"range",className:"ds-volume-slider","aria-label":"Chime volume",min:0,max:100,step:5,value:e.soundCuesVolume,disabled:!e.soundCuesEnabled,onChange:i=>o(Number(i.target.value)),onPointerUp:n,onKeyUp:i=>{["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(i.key)&&n()}}),c("span",{className:"ds-volume-pct",children:[e.soundCuesVolume,"%"]}),r("button",{type:"button",className:"ds-btn",disabled:!e.soundCuesEnabled,onClick:n,children:"Test chime"})]})})]})]})}function Mi({values:e,onSave:t}){let o=M(()=>re(e),[e]),n=fo();return c("section",{id:"ds-sec-audio",className:"ds-settings-section","aria-labelledby":"ds-audio-feedback-title",children:[c("div",{className:"ds-settings-section-head",children:[r("h2",{id:"ds-audio-feedback-title",className:"ds-settings-section-title",children:"Audio & Feedback"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>t({micDeviceId:B,micLabel:"",soundCuesEnabled:String(!0),soundCuesVolume:String(75)}),children:"Reset"})]}),r(ki,{prefs:o,audio:n,onSelect:(d,a)=>t({micDeviceId:d,micLabel:a})}),r(Ni,{prefs:o,onToggle:()=>{let d=!o.soundCuesEnabled;t({soundCuesEnabled:String(d)}),d&&W("start",{enabled:!0,volume:o.soundCuesVolume})},onVolumeChange:d=>t({soundCuesVolume:String(d)})})]})}function _i(e){return e===0?"Unlimited":`${e.toLocaleString()} entries`}function Li(e){return e===0?"Forever":e===365?"1 year":`${e} days`}function bo(e,t){return e.includes(t)?[...e]:[...e,t]}function Oi({enabled:e,onToggle:t}){return c("div",{className:"ds-settings-row",children:[c("div",{className:"ds-settings-row-info",children:[r("span",{id:"ds-history-enabled-label",className:"ds-settings-row-label",children:"Save activity history"}),r("small",{className:"ds-settings-row-help",children:"Store text and metadata from dictations and Draft Studio refinements locally. Audio recordings are never saved."})]}),r("div",{className:"ds-settings-row-control end",children:r("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e,"aria-labelledby":"ds-history-enabled-label",onClick:t})})]})}function Hi({prefs:e,onSave:t}){let o=M(()=>bo(ro,e.historyMaxEntries),[e.historyMaxEntries]),n=M(()=>bo(io,e.historyMaxDays),[e.historyMaxDays]);return c($,{children:[c("div",{className:"ds-settings-row",children:[c("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-history-max-entries",className:"ds-settings-row-label",children:"Maximum entries"}),r("small",{className:"ds-settings-row-help",children:"Starred entries are exempt from automatic pruning."})]}),r("div",{className:"ds-settings-row-control",children:r("select",{id:"ds-history-max-entries",className:"ds-select","aria-label":"Maximum history entries",value:String(e.historyMaxEntries),onChange:i=>t({historyMaxEntries:i.target.value}),children:o.map(i=>r("option",{value:String(i),children:_i(i)},i))})})]}),c("div",{className:"ds-settings-row",children:[c("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-history-max-days",className:"ds-settings-row-label",children:"Retention period"}),r("small",{className:"ds-settings-row-help",children:"Older non-starred entries are pruned automatically."})]}),r("div",{className:"ds-settings-row-control",children:r("select",{id:"ds-history-max-days",className:"ds-select","aria-label":"History retention period",value:String(e.historyMaxDays),onChange:i=>t({historyMaxDays:i.target.value}),children:n.map(i=>r("option",{value:String(i),children:Li(i)},i))})})]})]})}function ji({includeStarred:e,clearing:t,onIncludeStarredChange:o,onCancel:n,onConfirm:i}){return c("div",{role:"alertdialog","aria-label":"Confirm clear activity history",className:"ds-settings-confirm",children:[c("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[r("strong",{style:{fontSize:12},children:"Clear all activity history?"}),c("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[r("input",{type:"checkbox",checked:e,onChange:s=>o(s.target.checked)}),r("span",{children:"Also delete starred entries"})]})]}),c("div",{style:{display:"flex",gap:6},children:[r("button",{type:"button",className:"ds-btn",disabled:t,onClick:n,children:"Cancel"}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:t,onClick:i,children:t?"Clearing\u2026":"Confirm clear"})]})]})}function Fi({rpc:e}){let[t,o]=g(!1),[n,i]=g(!1),[s,d]=g(!1),[a,l]=g(null),u=async()=>{d(!0),l(null);try{let p=await e.call($e,{includeStarred:n});o(!1),i(!1),p?.ok?l(p.deletedCount===0?"No matching history entries to clear.":`Cleared ${p.deletedCount} history ${p.deletedCount===1?"entry":"entries"}.`):l("History storage is unavailable.")}catch{l("Could not clear history.")}finally{d(!1)}};return r("div",{className:`ds-settings-row ${t?"stacked":""}`,children:t?r(ji,{includeStarred:n,clearing:s,onIncludeStarredChange:i,onCancel:()=>o(!1),onConfirm:()=>void u()}):c($,{children:[c("div",{className:"ds-settings-row-info",children:[r("span",{className:"ds-settings-row-label",children:"Clear history"}),r("small",{className:"ds-settings-row-help",children:"Remove stored dictation and refinement history from this machine."}),a?r("div",{role:"status",style:{fontSize:11.5,color:"var(--ds-text-muted)",marginTop:4},children:a}):null]}),r("div",{className:"ds-settings-row-control end",children:r("button",{type:"button",className:"ds-btn ds-btn-danger",onClick:()=>{i(!1),o(!0)},children:"Clear history"})})]})})}function Ui({rpc:e,values:t,onSave:o}){let n=M(()=>ao(t),[t]);return c("section",{id:"ds-sec-history",className:"ds-settings-section","aria-labelledby":"ds-history-privacy-title",children:[c("div",{className:"ds-settings-section-head",children:[r("h2",{id:"ds-history-privacy-title",className:"ds-settings-section-title",children:"History & Privacy"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>o({historyEnabled:String(!0),historyMaxEntries:String(500),historyMaxDays:String(90)}),children:"Reset"})]}),r(Oi,{enabled:n.historyEnabled,onToggle:()=>o({historyEnabled:String(!n.historyEnabled)})}),r(Hi,{prefs:n,onSave:o}),r(Fi,{rpc:e})]})}function Vi({terms:e,atLimit:t,onRemove:o,onClearAll:n}){return c($,{children:[r("div",{className:"ds-dict-well",children:e.length>0?r("ul",{className:"ds-dict-pills","aria-label":"Dictionary terms",children:e.map(i=>c("li",{className:"ds-dict-pill",children:[r("span",{className:"ds-dict-pill-text",children:i}),r("button",{type:"button",className:"ds-dict-pill-remove",onClick:()=>o(i),"aria-label":`Remove ${i}`,title:`Remove ${i}`,children:"\xD7"})]},i))}):r("span",{className:"ds-dict-empty",children:"No terms added yet. Type a term above or paste a comma-separated list."})}),c("div",{className:"ds-dict-footer",children:[c("span",{className:"ds-dict-count",children:[e.length===1?"1 term active":`${e.length} terms active`,t?` (max ${200})`:""]}),r("button",{type:"button",className:"ds-btn ds-dict-clear-btn",onClick:n,disabled:e.length===0,children:"Clear all"})]})]})}function zi({label:e,help:t,value:o,resetSignal:n,onChange:i}){let[s,d]=g(""),a=M(()=>Vt(o),[o]),l=a.length>=200;R(()=>{n>0&&d("")},[n]);let u=()=>{let m=s.trim();if(!m||l)return;let f=oo(a,m);d(""),f.length!==a.length&&i(zt(f))};return c("div",{className:"ds-settings-row stacked",children:[c("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-dictionary-input",className:"ds-settings-row-label",children:e}),t&&r("small",{className:"ds-settings-row-help",children:t})]}),c("div",{className:"ds-dict-container",children:[c("div",{className:"ds-dict-input-row",children:[r("input",{id:"ds-dictionary-input",type:"text",className:"ds-dict-input",value:s,onChange:m=>d(m.target.value),onKeyDown:m=>{m.key==="Enter"&&(m.preventDefault(),u())},onPaste:m=>{let f=m.clipboardData?.getData("text");if(!f||!/[\r\n]/.test(f))return;m.preventDefault();let b=m.currentTarget.selectionStart??s.length,v=m.currentTarget.selectionEnd??s.length;d(s.slice(0,b)+f.replace(/[\r\n]+/g,", ")+s.slice(v))},placeholder:"Type a term and press Enter (or paste comma-separated)...",disabled:l}),r("button",{type:"button",className:"ds-btn ds-btn-primary ds-dict-add-btn",onClick:u,disabled:!s.trim()||l,children:"+ Add"})]}),r(Vi,{terms:a,atLimit:l,onRemove:m=>i(zt(a.filter(f=>f!==m))),onClearAll:()=>{d(""),i("")}})]})]})}function $i(e,t,o){let n=e.options;if(n&&e.key==="inputLanguage"&&t&&!n.includes(t))n=[...n,t];else if(n&&e.key==="sttProvider"){let s=new Set(o);s.add("system"),n=n.filter(d=>s.has(d))}let i=!!(e.key==="sttProvider"&&t&&n&&!n.includes(t));return{optionValues:n,isUnconfiguredSelection:i}}function Bi({field:e,values:t,availableSttProviders:o,resetSignal:n,onSave:i}){if(e.key==="dictionary")return r(zi,{label:e.label,help:e.help,value:t.dictionary??"",resetSignal:n,onChange:u=>i({dictionary:u})});let s=t[e.key]??Bt[e.key]??"",{optionValues:d,isUnconfiguredSelection:a}=$i(e,s,o),l=`ds-setting-${e.key}`;return c("div",{className:`ds-settings-row ${e.multiline?"stacked":""}`,children:[c("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:l,className:"ds-settings-row-label",children:e.label}),e.help&&r("small",{className:"ds-settings-row-help",children:e.help})]}),r("div",{className:"ds-settings-row-control",children:d?c("select",{id:l,className:"ds-select",value:a?"":s,onChange:u=>i({[e.key]:u.target.value}),children:[a&&r("option",{value:"",disabled:!0,hidden:!0,children:`${go[s]??s} (Not configured)`}),d.map(u=>r("option",{value:u,children:go[u]??u},u))]}):e.multiline?r("textarea",{id:l,className:"ds-custom-prompt-input",value:t[e.key]??"",onChange:u=>i({[e.key]:u.target.value})}):r("input",{id:l,type:e.secret?"password":"text",className:"ds-select",value:t[e.key]??"",onChange:u=>i({[e.key]:u.target.value}),placeholder:e.secret?"Enter API key\u2026":void 0})})]})}function Gi(e){let[t,o]=g(e[0]?.id??"ds-sec-voice"),n=y(null);R(()=>{let s=n.current;if(!s)return;let d=()=>{let a=s.scrollTop+40,l=e[0]?.id??"ds-sec-voice";for(let u of e){let p=document.getElementById(u.id);p&&p.offsetTop-s.offsetTop<=a&&(l=u.id)}o(l)};return s.addEventListener("scroll",d,{passive:!0}),()=>s.removeEventListener("scroll",d)},[e]);let i=h(s=>{o(s);let d=document.getElementById(s);d&&typeof d.scrollIntoView=="function"&&d.scrollIntoView({behavior:"smooth",block:"start"})},[]);return{activeSectionId:t,scrollRef:n,jumpToSection:i}}function $t({category:e,id:t,titleId:o,values:n,availableSttProviders:i,resetSignal:s,onSave:d,onResetVoice:a}){let l=Pi[e]??[];return c("section",{id:t,className:"ds-settings-section","aria-labelledby":o,children:[c("div",{className:"ds-settings-section-head",children:[r("h2",{id:o,className:"ds-settings-section-title",children:e}),e!=="Connections"?r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>{e==="Voice & transcription"&&a(),d(Object.fromEntries(l.map(u=>[u.key,Bt[u.key]??""])))},children:"Reset"}):null]}),e==="Connections"?r("p",{className:"ds-settings-note",children:"Manage API keys in Zana\u2019s Draft Studio plugin settings."}):null,l.filter(u=>!(u.key==="customPrompt"&&n.tone!=="custom")).map(u=>r(Bi,{field:u,values:n,availableSttProviders:i,resetSignal:s,onSave:d},u.key))]})}function Wi(e){let[t,o]=g({}),[n,i]=g(["system"]),[s,d]=g("Loading\u2026"),[a,l]=g(null),[u,p]=g(0),m=y(0),f=y({}),b=y(!0),v=y(e);v.current=e;let x=h(()=>{v.current.call(ye).then(S=>{b.current&&i(We(S))}).catch(()=>{})},[]);ae(Be,x),ae(Ge,x),R(()=>{b.current=!0;let S=!0;return v.current.call(xe).then(A=>{if(!S)return;let T=A||{};f.current=T,o(T),ge(T),d("Saved")}).catch(()=>{S&&d("Could not load settings")}),x(),()=>{S=!1,b.current=!1}},[x]);let w=h(S=>{let A=++m.current,T=f.current={...f.current,...S};o(T),ge(T),d("Saving\u2026"),v.current.call(ie,T).then(()=>{A===m.current&&(l(null),d("Saved"))}).catch(()=>{A===m.current&&(l(T),d("Could not save settings."))})},[]),I=h(()=>p(S=>S+1),[]);return{values:t,availableSttProviders:n,status:s,failedPatch:a,resetSignal:u,refreshStatus:x,save:w,triggerVoiceReset:I}}function ho({rpc:e,onBack:t,pluginId:o}){ee();let n=Wi(e),i=M(()=>[{id:"ds-sec-voice",label:"Voice & transcription"},{id:"ds-sec-whisper",label:"Local Whisper"},{id:"ds-sec-audio",label:"Audio & Feedback"},{id:"ds-sec-studio",label:"Draft Studio"},{id:"ds-sec-history",label:"History & Privacy"},{id:"ds-sec-connections",label:"Connections"},...o?[{id:"ds-sec-visibility",label:"Visibility"}]:[]],[o]),{activeSectionId:s,scrollRef:d,jumpToSection:a}=Gi(i);return c("div",{className:"ds-settings-shell",children:[c("div",{className:"ds-settings-topbar",children:[c("div",{className:"ds-settings-heading-group",children:[r("h1",{className:"ds-settings-title",children:"Settings"}),r("span",{className:"ds-settings-subtitle",children:"Configure voice and cleanup defaults"})]}),c("div",{className:"ds-settings-topbar-right",children:[c("div",{className:"ds-settings-status",children:[r("span",{role:"status",children:n.status}),n.failedPatch?r("button",{type:"button",className:"ds-btn",onClick:()=>n.save(n.failedPatch),children:"Retry"}):null]}),r("button",{type:"button",className:"ds-btn",onClick:t,children:"Back to Studio"})]})]}),c("div",{className:"ds-settings-body",children:[r("nav",{className:"ds-settings-nav","aria-label":"Settings sections",children:i.map(l=>r("button",{type:"button",className:"ds-settings-nav-item","aria-current":s===l.id?"true":void 0,onClick:()=>a(l.id),children:l.label},l.id))}),r("main",{className:"ds-settings-scroll",ref:d,children:c("div",{className:"ds-settings-content",children:[r($t,{category:"Voice & transcription",id:"ds-sec-voice",titleId:"ds-voice-title",values:n.values,availableSttProviders:n.availableSttProviders,resetSignal:n.resetSignal,onSave:n.save,onResetVoice:n.triggerVoiceReset}),r("div",{id:"ds-sec-whisper",className:"ds-settings-section",children:r(to,{rpc:e,sttProvider:n.values.sttProvider??Bt.sttProvider,llmProvider:n.values.llmProvider,onApplyPreset:n.save,onReadyChange:n.refreshStatus})}),r(Mi,{values:n.values,onSave:n.save}),r($t,{category:"Draft Studio",id:"ds-sec-studio",titleId:"ds-studio-title",values:n.values,availableSttProviders:n.availableSttProviders,resetSignal:n.resetSignal,onSave:n.save,onResetVoice:n.triggerVoiceReset}),r(Ui,{rpc:e,values:n.values,onSave:n.save}),r($t,{category:"Connections",id:"ds-sec-connections",titleId:"ds-connections-title",values:n.values,availableSttProviders:n.availableSttProviders,resetSignal:n.resetSignal,onSave:n.save,onResetVoice:n.triggerVoiceReset}),o?r("div",{id:"ds-sec-visibility",className:"ds-settings-section",children:r(dt,{pluginId:o})}):null]})})]})]})}function Yi(e){try{return Bn(localStorage.getItem(e))}catch{return Ht}}function yo(e,t){let o=Dt(e),n=y(!1),[i,s]=g(null),[d,a]=g(""),[l,u]=g(""),[p,m]=g(null),f=y(null),[b,v]=g(null),x=y(null),[w,I]=g("assistant"),[S,A]=g("assistant"),[T,O]=g("system"),[H,_]=g(""),[F,P]=g(C.improve),[E,U]=g("standard"),[Y,Z]=g(be),[k,N]=g(""),V=h(L=>{f.current=L,m(L)},[]),K=h(L=>{x.current=L,v(L)},[]),X=h(L=>{a(L.inputText),u(L.outputText),V(L.historyEntryId),K(L.resultHistoryEntryId),I(L.selectedProviderId),A(L.selectedModelId),n.current=L.userManuallySelected,O(L.sttProvider),_(L.sttModel),P(L.selectedPresetId),U(L.selectedToneId),Z(L.targetLanguage),N(L.customPrompt)},[V,K]);return R(()=>{X(Yi(o)),s(o)},[o,X]),R(()=>{i!==o||t||(!d.trim()&&f.current!==null&&V(null),!l.trim()&&x.current!==null&&K(null))},[i,o,d,l,t,V,K]),R(()=>{if(i===o)try{localStorage.setItem(o,JSON.stringify({inputText:d,outputText:l,historyEntryId:p,resultHistoryEntryId:b,selectedProviderId:w,selectedModelId:S,userManuallySelected:n.current,sttProvider:T,sttModel:H,selectedPresetId:F,selectedToneId:E,targetLanguage:Y,customPrompt:k}))}catch{}},[i,o,d,l,p,b,w,S,T,H,F,E,Y,k]),{inputText:d,setInputText:a,outputText:l,setOutputText:u,draftHistoryIdRef:f,updateDraftHistoryId:V,resultHistoryIdRef:x,updateResultHistoryId:K,selectedProviderId:w,setSelectedProviderId:I,selectedModelId:S,setSelectedModelId:A,userManuallySelectedModel:n,sttProvider:T,setSttProvider:O,sttModel:H,setSttModel:_,selectedPresetId:F,setSelectedPresetId:P,selectedToneId:E,setSelectedToneId:U,targetLanguage:Y,setTargetLanguage:Z,customPrompt:k,setCustomPrompt:N}}var G={FREE_OR_LOCAL:0,NANO:10,FLASH_LITE:12,MINI:20,SPARK:22,FLASH:25,LIGHTWEIGHT:28,OPEN_WEIGHT:32,HAIKU:35,REASONING_MINI:42,NEUTRAL_DEFAULT:50,STANDARD_GPT:60,CODEX:62,PRO:65,SONNET:70,REASONING_FULL:75,FLAGSHIP_PRO:85,OPUS:95},Ki=[{pattern:/(?:^|[:\s-])free(?=$|[\s)\]])|\bollama\b|\b:local\b/,rank:G.FREE_OR_LOCAL},{pattern:/\bnano\b/,rank:G.NANO},{pattern:/\bflash[- ]?lite\b/,rank:G.FLASH_LITE},{pattern:/\bo[134][- ]mini\b/,rank:G.REASONING_MINI},{pattern:/\bmini\b/,rank:G.MINI},{pattern:/\bspark\b/,rank:G.SPARK},{pattern:/\bflash\b/,rank:G.FLASH},{pattern:/\b(?:lite|light|micro|tiny|small|instant)\b/,rank:G.LIGHTWEIGHT},{pattern:/\bhaiku\b/,rank:G.HAIKU},{pattern:/\bopus\b/,rank:G.OPUS},{pattern:/\b(?:codex[- ]max|ultra|heavy|max)\b/,rank:G.FLAGSHIP_PRO},{pattern:/\b(?:gpt|o[134])[a-z0-9.-]*[- ]pro\b/,rank:G.FLAGSHIP_PRO},{pattern:/\bsonnet\b/,rank:G.SONNET},{pattern:/\b(?:o1|o3|o4)\b/,rank:G.REASONING_FULL},{pattern:/\bpro\b/,rank:G.PRO},{pattern:/\bcodex\b/,rank:G.CODEX},{pattern:/\bgpt[- ]?\d/,rank:G.STANDARD_GPT},{pattern:/\bdeepseek[- ]?(?:r1|reasoner)\b/,rank:G.REASONING_MINI},{pattern:/\b(?:deepseek|llama|qwen|gemma|mistral)\b/,rank:G.OPEN_WEIGHT}];function xo(e){let o=`${e.id} ${e.label??""}`.toLowerCase().replace(/[_/]+/g," ");for(let n of Ki)if(n.pattern.test(o))return n.rank;return G.NEUTRAL_DEFAULT}function qi(e,t){let o=xo(e)-xo(t);return o!==0?o:(e.label||e.id).localeCompare(t.label||t.id,void 0,{sensitivity:"base",numeric:!0})}function Gt(e){return[...e].sort(qi)}var Zi={"assistant:assistant":"assistant"};function Xi(e,t){return[...e].sort((o,n)=>t(o).localeCompare(t(n),void 0,{sensitivity:"base",numeric:!0}))}function So(e,t){let o=e.toLowerCase();return!!(t.providerId&&o===t.providerId.toLowerCase()||t.familyId&&o.includes(t.familyId.toLowerCase()))}function Ji(e){return zn.map(t=>{let o=So(t.id,e);return{...t,isComposerMatch:o,models:Gt(t.models).map(n=>({...n,isComposerMatch:o}))}})}function Qi(e,t){let o=So(e.providerId,t),n=Gt(e.models).map(i=>({id:i.id,key:Zi[`${e.providerId}:${i.id}`]??i.id,label:i.label||i.id,providerId:e.providerId,isComposerMatch:o}));return{id:e.providerId,displayName:e.displayName||e.providerId,isComposerMatch:o,error:e.error??null,models:n}}function wo(e,t){let o=(e??[]).filter(i=>Array.isArray(i.models)&&i.models.length>0),n=o.length===0?Ji(t):o.map(i=>Qi(i,t));return Xi(n,i=>i.displayName||i.id)}function es(e,t){let o=e.find(n=>n.isComposerMatch&&n.models.length>0)??e.find(n=>n.isComposerMatch);if(o){let n=o.models[0];return{providerId:o.id,modelId:n?n.key||n.id:void 0}}if(t&&t.providerId!=="assistant"){let n=e.find(i=>i.id===t.providerId&&i.models.length>0);if(n){let s=(t.modelId?n.models.find(d=>d.id===t.modelId||d.key===t.modelId):void 0)??n.models[0];return{providerId:n.id,modelId:s?s.key||s.id:void 0}}}return null}function ts(e,t,o){let n=e.indexOf(it),i=n>=0?e.slice(0,n):null,s=n>=0?e.slice(n+it.length):e,d=i?t.filter(a=>a.id===i):t;for(let a of d){let l=a.models.find(u=>u.key===s||u.id===s);if(l)return{providerId:a.id,selectedModelKey:l.key||l.id,actualModelId:l.id}}return{providerId:o,selectedModelKey:"",actualModelId:s}}function ns(e,t,o){let[n,i]=g(null),[s,d]=g(!0),[a,l]=g(null),u=y(0),p=y(null),m=h(()=>{p.current&&(clearTimeout(p.current),p.current=null)},[]),f=h((b={})=>{let v=b.refresh===!0,x=b.retryAttempt??0;m();let w=++u.current;d(!0),(v||x===0)&&l(null);let I=()=>{!t.current||x>=_t.length||(p.current=setTimeout(()=>{t.current&&f({retryAttempt:x+1})},_t[x]))};e.current.call(ln,v?{refresh:!0}:void 0).then(S=>{if(!t.current||u.current!==w)return;let A=Array.isArray(S)?S:[];i(A),d(!1),!A.some(O=>O.providerId!=="assistant"&&Array.isArray(O.models)&&O.models.length>0)&&!v&&I()}).catch(()=>{!t.current||u.current!==w||(d(!1),l("Could not load Composer models. Using Zana Assistant."),I())})},[m,t,e]);return ae(Ge,b=>{!t.current||!Array.isArray(b)||(u.current++,i(b),d(!1),l(null),m(),o())}),R(()=>()=>{u.current++,m()},[m]),{discoveredProviders:n,isLoadingModels:s,modelsLoadError:a,loadAvailableModels:f}}function Io({rpc:e,mountedRef:t,composerProviderId:o,composerFamilyId:n,selectedProviderId:i,setSelectedProviderId:s,selectedModelId:d,setSelectedModelId:a,userManuallySelectedModel:l,savedLlmSettings:u,onModelsRealtimeRefresh:p,onErrorNotice:m}){let[f,b]=g(!0),v=y(e);v.current=e;let{discoveredProviders:x,isLoadingModels:w,modelsLoadError:I,loadAvailableModels:S}=ns(v,t,p),A=M(()=>wo(x,{providerId:o,familyId:n}),[x,o,n]),T=M(()=>A.find(P=>P.id===i)??A[0],[A,i]),O=T?.models??[],H=M(()=>O.find(P=>P.id===d||P.key===d)??O[0],[O,d]);R(()=>{if(x===null||l.current||A.length===0)return;let P=es(A,u);P&&(s(P.providerId),P.modelId&&a(P.modelId))},[x,A,u,a,s,l]);let _=h(P=>{b(P);let E=P?T?.id??"assistant":"none",U=P?H?.id??"assistant":"";v.current.call(ie,{llmProvider:E,llmModel:U}).catch(()=>{m("Could not update cleanup setting.")})},[H?.id,T?.id,m]),F=h(P=>{l.current=!0;let E=ts(P,A,i);E.selectedModelKey&&(s(E.providerId),a(E.selectedModelKey)),f&&v.current.call(ie,{llmProvider:E.providerId,llmModel:E.actualModelId}).catch(()=>{m("Could not update refinement model setting.")})},[f,m,A,i,a,s,l]);return{isLoadingModels:w,modelsLoadError:I,autoCleanupEnabled:f,setAutoCleanupEnabled:b,providerOptions:A,activeProvider:T,activeModel:H,loadAvailableModels:S,handleToggleAutoCleanup:_,handleGroupedModelChange:F}}function To(){let[e,t]=g(null),[o,n]=g(null),i=y(null),s=y(null),d=h(()=>{i.current&&(clearTimeout(i.current),i.current=null),s.current&&(clearTimeout(s.current),s.current=null)},[]);R(()=>d,[d]);let a=h((u,p=2500)=>{i.current&&clearTimeout(i.current),t(u),i.current=setTimeout(()=>{t(m=>m===u?null:m)},p)},[]),l=h((u,p=2500)=>{s.current&&clearTimeout(s.current),n(u),s.current=setTimeout(()=>{n(m=>m===u?null:m)},p)},[]);return{statusNotice:e,insertNotice:o,setStatusNotice:t,flashStatusNotice:a,flashInsertNotice:l}}function os(e,t,o){return e===C.translate?"standard":e===C.custom?"custom":e===C.improve?t:o||"technical"}function rs(e){return e.presetId&&Le.has(e.presetId)?e.presetId:e.targetLanguage?C.translate:e.tone==="custom"?C.custom:C.improve}function is({inputText:e,outputText:t,setInputText:o,flashStatusNotice:n}){let[i,s]=g(!1),[d,a]=g(!1),l=y(null),u=y(null);R(()=>()=>{l.current&&clearTimeout(l.current),u.current&&clearTimeout(u.current)},[]);let p=h(async()=>{try{let b=await navigator.clipboard.readText();if(!b||!b.trim()){n("Clipboard is empty.");return}o(v=>me(v,b)),n("Pasted from clipboard into input draft!")}catch{n("Clipboard access denied or unavailable.")}},[n,o]),m=h(async()=>{e&&(await de(e)?(a(!0),l.current&&clearTimeout(l.current),l.current=setTimeout(()=>a(!1),2e3),n("Input draft copied to clipboard!")):n("Failed to copy to clipboard.",3e3))},[n,e]),f=h(async()=>{t&&(await de(t)?(s(!0),u.current&&clearTimeout(u.current),u.current=setTimeout(()=>s(!1),2e3),n("Refined output copied to clipboard!")):n("Failed to copy to clipboard.",3e3))},[n,t]);return{isCopiedInput:d,isCopiedOutput:i,handlePasteInput:p,handleCopyInput:m,handleCopyOutput:f}}function ss({rpc:e,mountedRef:t,projectId:o,activeThreadId:n,inputText:i,setOutputText:s,draftHistoryIdRef:d,updateDraftHistoryId:a,updateResultHistoryId:l,selectedPresetId:u,selectedToneId:p,targetLanguage:m,customPrompt:f,activeProvider:b,activeModelId:v,flashStatusNotice:x}){let[w,I]=g(!1),[S,A]=g(null),T=y(0),O=h(()=>{T.current++,t.current&&I(!1)},[t]);R(()=>()=>{T.current++,t.current&&I(!1)},[t,o]);let H=h(async()=>{let F=i.trim();if(!F||w||!v||u===C.custom&&!f.trim())return;let P=Ee.find(N=>N.id===u),E=u===C.custom,U=u===C.translate,Y=os(u,p,P?.tone),Z=b?.id??"assistant",k=++T.current;I(!0);try{let N=await e.call(dn,{text:F,tone:Y,...U?{targetLanguage:m}:{},...E?{customPrompt:f.trim()}:{},...!E&&!U&&P?.instruction?{instruction:P.instruction}:{},llmProvider:Z,llmModel:v,source:"studio",presetId:u,...o?{projectId:o}:{},...n?{threadId:n}:{},...d.current?{historyEntryId:d.current}:{}});if(!t.current||T.current!==k)return;N.ok?(N.historyEntryId&&(a(N.historyEntryId),l(N.historyEntryId)),s(N.text),A(`${b?.displayName||Z}: ${N.llmModel||v}`)):x(N.message,4e3)}catch(N){if(!t.current||T.current!==k)return;x(N instanceof Error?N.message:"Refinement request failed.",4e3)}finally{t.current&&T.current===k&&I(!1)}},[v,b,n,f,d,x,i,w,t,o,e,u,p,s,m,a,l]),_=y(H);return _.current=H,{isRefining:w,lastUsedModel:S,handleRefine:H,handleRefineRef:_,invalidateRefinement:O}}function as(e,t,o,n){return h(i=>{if(i){if(e&&typeof e.updateText=="function")try{e.updateText(s=>me(s,i)),e.focus?.(),o("Inserted into Composer!"),n("Inserted into Composer!");return}catch{}if(t&&typeof t.toCompose=="function"){t.toCompose({initialPrompt:i,focusPrompt:!0}),o("Opened in New Thread Composer!"),n("Opened in New Thread Composer!");return}de(i).then(s=>{n(s?"No active composer \u2014 copied prompt to clipboard.":"Composer focus unavailable.",3e3)})}},[e,o,n,t])}function Ro(e){let[t,o]=g(!1),n=M(()=>e.outputText&&t?rt(e.inputText,e.outputText):[],[e.inputText,e.outputText,t]),i=ss(e),s=is(e),d=as(e.composer,e.navigate,e.flashInsertNotice,e.flashStatusNotice),a=h(()=>{e.inputText&&(i.invalidateRefinement(),e.setInputText(""),e.updateDraftHistoryId(null),e.flashStatusNotice("Draft cleared."))},[e.flashStatusNotice,e.inputText,e.setInputText,e.updateDraftHistoryId,i.invalidateRefinement]),l=h(()=>{e.outputText&&(i.invalidateRefinement(),e.setOutputText(""),o(!1),e.updateResultHistoryId(null),e.flashStatusNotice("Result cleared."))},[e.flashStatusNotice,e.outputText,e.setOutputText,e.updateResultHistoryId,i.invalidateRefinement]),u=h(()=>{e.outputText&&(i.invalidateRefinement(),e.setInputText(e.outputText),e.updateDraftHistoryId(e.resultHistoryIdRef.current),e.setOutputText(""),e.updateResultHistoryId(null),o(!1),e.flashStatusNotice("Refined output moved to input draft."))},[e.flashStatusNotice,e.outputText,e.resultHistoryIdRef,e.setInputText,e.setOutputText,e.updateDraftHistoryId,e.updateResultHistoryId,i.invalidateRefinement]),p=h(m=>{i.invalidateRefinement(),e.updateDraftHistoryId(null),e.updateResultHistoryId(null),e.setInputText(m.rawText),e.setOutputText(m.kind==="refinement"||m.outputText!==m.rawText?m.outputText:""),(m.kind==="refinement"||m.presetId||m.targetLanguage||m.customPrompt)&&(e.setSelectedPresetId(rs(m)),m.tone&&ne.some(f=>f.id===m.tone)&&e.setSelectedToneId(m.tone),m.targetLanguage&&e.setTargetLanguage(le(m.targetLanguage)?.code??be),e.setCustomPrompt(m.customPrompt??"")),o(!1),e.setPendingLoadEntry(null),e.setSettingsOpen(!1),e.setActiveTab("studio"),e.flashStatusNotice("Loaded entry into Studio.")},[e.flashStatusNotice,e.setActiveTab,e.setCustomPrompt,e.setInputText,e.setOutputText,e.setPendingLoadEntry,e.setSelectedPresetId,e.setSelectedToneId,e.setSettingsOpen,e.setTargetLanguage,e.updateDraftHistoryId,e.updateResultHistoryId,i.invalidateRefinement]);return{isRefining:i.isRefining,lastUsedModel:i.lastUsedModel,showDiff:t,setShowDiff:o,isCopiedInput:s.isCopiedInput,isCopiedOutput:s.isCopiedOutput,diffTokens:n,handleRefine:i.handleRefine,handleRefineRef:i.handleRefineRef,handlePasteInput:s.handlePasteInput,handleCopyInput:s.handleCopyInput,handleCopyOutput:s.handleCopyOutput,handleClearDraft:a,handleClearResult:l,handleReplaceInput:u,insertTextIntoComposer:d,applyHistoryEntryToStudio:p}}function ds(e,t,o){let n=e||{};typeof n.sttProvider=="string"&&n.sttProvider&&t.setSttProvider(n.sttProvider),typeof n.sttModel=="string"&&t.setSttModel(n.sttModel),typeof n.llmProvider=="string"&&n.llmProvider&&n.llmProvider!=="none"?o({providerId:n.llmProvider,modelId:typeof n.llmModel=="string"&&n.llmModel?n.llmModel:void 0}):n.llmProvider==="none"&&o(null),e&&typeof e=="object"&&t.updateAudioPrefsIfChanged(ge(n))}function Co(e){let[t,o]=g(null),n=y(!0),i=y(0),s=y(0),d=y(e.rpc);d.current=e.rpc;let a=y(e);a.current=e;let l=h(m=>{m&&(m.llmProvider&&a.current.setAutoCleanupEnabled(m.llmProvider!=="none"),m.sttProvider&&a.current.setSttProvider(m.sttProvider),typeof m.sttKeyConfigured=="boolean"&&a.current.setSttKeyConfigured(m.sttKeyConfigured),a.current.setAvailableSttProviders(We(m)))},[]),u=h(()=>{let m=++i.current;d.current.call(ye).then(f=>{n.current&&i.current===m&&l(f)}).catch(()=>{})},[l]),p=h(()=>{let m=++s.current;d.current.call(xe).then(f=>{!n.current||s.current!==m||ds(f,a.current,o)}).catch(()=>{})},[]);return R(()=>(n.current=!0,u(),p(),()=>{n.current=!1,i.current++,s.current++}),[p,u]),{mountedRef:n,savedLlmSettings:t,refreshStatus:u,loadStudioSettings:p}}async function ls(e,t,o,n){let i=await e.stop();if(!n.isCurrentOp())return;W("stop",o);let s=await Xe(n.rpcRef.current,i);if(!n.isCurrentOp())return;let d=await n.rpcRef.current.call(ze,{audio:s.base64,mimeType:s.mimeType,transcriptionOnly:!0,source:"studio",...n.projectId?{projectId:n.projectId}:{},...n.activeThreadId?{threadId:n.activeThreadId}:{},...typeof t=="number"?{audioDurationMs:t}:{},...n.draftHistoryIdRef.current?{historyEntryId:n.draftHistoryIdRef.current}:{}});n.isCurrentOp()&&(d.ok&&d.status==="ok"?(W("complete",o),d.historyEntryId&&n.updateDraftHistoryId(d.historyEntryId),n.setInputText(a=>me(a,d.text)),n.setDictationError(null)):d.ok&&d.status==="no-speech"?n.flashStatusNotice("No speech detected. Try speaking closer to the microphone.",4e3):d.ok||(W("error",o),n.flashStatusNotice(d.message,4e3),n.setDictationError(d.message),d.code==="MISSING_KEY"&&(n.setSttKeyConfigured(!1),n.refreshStatus())))}function cs(e,t,o){let n=y(null),i=y(null),s=h(()=>{n.current&&(clearInterval(n.current),n.current=null),i.current&&(clearInterval(i.current),i.current=null)},[]),d=h(()=>{s(),n.current=setInterval(()=>t(a=>a+1),1e3),i.current=setInterval(()=>{e.current&&o(e.current.getAudioLevel?.()??null)},100)},[e,s,o,t]);return{clearStudioTimers:s,startStudioTimers:d}}function us({rpcRef:e,setSttProvider:t,setSttModel:o,setDictationError:n,refreshStatus:i,flashStatusNotice:s}){let d=h(l=>{t(l),n(null),e.current.call(ie,{sttProvider:l}).then(()=>i()).catch(()=>s("Could not update speech provider setting."))},[s,i,e,n,t]),a=h(l=>{o(l),e.current.call(ie,{sttModel:l}).catch(()=>s("Could not update speech model setting."))},[s,e,o]);return{handleSttProviderChange:d,handleSttModelChange:a}}function Eo({rpc:e,mountedRef:t,projectId:o,activeThreadId:n,sttProvider:i,setSttProvider:s,setSttModel:d,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:u,refreshStatus:p,flashStatusNotice:m,startSession:f=pe}){let[b,v]=g(!0),[x,w]=g(["system"]),[I,S]=g(null),[A,T]=g(!1),[O,H]=g(!1),[_,F]=g(!1),[P,E]=g(0),[U,Y]=g(null),[Z,k]=g(()=>fe()),N=y(Z);N.current=Z;let V=y(null),K=y(null),X=y(!1),L=y(0),He=y(o);He.current=o;let lt=y(e);lt.current=e;let{clearStudioTimers:ve,startStudioTimers:Yt}=cs(V,E,Y),Kt=us({rpcRef:lt,setSttProvider:s,setSttModel:d,setDictationError:S,refreshStatus:p,flashStatusNotice:m}),Po=h(j=>{k(z=>z.micDeviceId===j.micDeviceId&&z.micLabel===j.micLabel&&z.soundCuesEnabled===j.soundCuesEnabled&&z.soundCuesVolume===j.soundCuesVolume?z:j)},[]);R(()=>()=>{L.current++,X.current=!1,K.current=null,ve(),V.current&&(V.current.cancel(),V.current=null),t.current&&(T(!1),H(!1),F(!1),Y(null))},[ve,t,o]);let je=h((j,z)=>()=>t.current&&L.current===j&&He.current===z,[t]),Fe=h(async j=>{let z=He.current,ct=++L.current,Ae=je(ct,z);H(!1),Y(null),ve();let te=V.current;V.current=null;let J=K.current;K.current=null;let he=J!==null?Math.max(0,Date.now()-J):void 0;if(te){F(!0);try{await ls(te,he,j,{rpcRef:lt,isCurrentOp:Ae,projectId:z,activeThreadId:n,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:u,setDictationError:S,setSttKeyConfigured:v,refreshStatus:p,flashStatusNotice:m})}catch(Pe){if(!Ae())return;W("error",j),m(Pe instanceof Error?Pe.message:"Transcription failed.")}finally{Ae()&&F(!1)}}},[n,ve,a,m,je,p,u,l]),qt=h(async(j,z)=>{if(S(null),oe(i)&&!b){W("error",z);let J=i==="openai"?"OpenAI":"Google Gemini";S(`API key required for direct ${J} speech-to-text. Switch to System (Zana Voice) below to dictate using host voice.`),m(`API key required for ${J}. Switch to System (Zana Voice) to dictate thoughts.`);return}let ct=He.current,Ae=++L.current,te=je(Ae,ct);X.current=!0,T(!0);try{let J=W("start",z);if(J&&(await J,!te()))return;let he=await(j.micDeviceId!==B?f({deviceId:j.micDeviceId}):f());if(!te()){he.cancel();return}he.onError=Pe=>{te()&&(V.current=null,K.current=null,H(!1),Y(null),ve(),W("error",z),S(Pe.message),m(Pe.message))},he.onAutoStop=()=>{te()&&(m("Recording limit reached. Transcribing captured audio."),Fe(z))},V.current=he,K.current=Date.now(),H(!0),E(0),Yt()}catch(J){if(!te())return;W("error",z),m(J instanceof Error?J.message:"Microphone access denied.")}finally{te()&&(X.current=!1,T(!1))}},[ve,m,je,f,Yt,Fe,b,i]),Do=h(async()=>{if(X.current||_)return;let j=N.current,z={enabled:j.soundCuesEnabled,volume:j.soundCuesVolume};O?await Fe(z):await qt(j,z)},[O,_,qt,Fe]),Zt=M(()=>{let j=new Set(x);return j.add("system"),Mt.filter(z=>j.has(z.id))},[x]);return{sttKeyConfigured:b,setSttKeyConfigured:v,availableSttProviders:x,setAvailableSttProviders:w,visibleSttOptions:Zt,isCurrentSttAvailable:Zt.some(j=>j.id===i),dictationError:I,setDictationError:S,isStarting:A,isRecording:O,isTranscribing:_,recordingSeconds:P,audioLevel:U,updateAudioPrefsIfChanged:Po,handleToggleDictation:Do,handleSttProviderChange:Kt.handleSttProviderChange,handleSttModelChange:Kt.handleSttModelChange}}function Ao({focusWindow:e,bringBack:t}){return ee(),c("div",{className:"ds-container","data-testid":"ds-detached-placeholder",children:[r("style",{children:_e}),r("div",{className:"ds-empty-state",children:c("div",{className:"ds-empty-card",children:[r("div",{className:"ds-empty-icon",children:r(st,{})}),r("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is open in its own window"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Focus the floating window or bring Draft Studio back to this project tab."}),c("div",{style:{display:"flex",gap:8,marginTop:4},children:[r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:e,children:"Focus Window"}),r("button",{type:"button",className:"ds-btn",onClick:t,children:"Bring Back"})]})]})})]})}function ps(e){let t=en();return t||(e&&e.replace(/^\/+/,"").toLowerCase()===Se?"history":"studio")}function ms(e){let[t,o]=g(()=>ps(e)),[n,i]=g(!1),[s,d]=g(null);return R(()=>{e&&e.replace(/^\/+/,"").toLowerCase()===Se&&(i(!1),o("history"))},[e]),R(()=>tn(a=>{i(!1),o(a)}),[]),{activeTab:t,setActiveTab:o,settingsOpen:n,setSettingsOpen:i,pendingLoadEntry:s,setPendingLoadEntry:d}}function fs(e){let t=yn(e.pluginId),o=hn(),n=Ie(),i=Te(),s=Ke(),d=Re(),a=Me(n?.scope,i).threadId,l=ms(e.subPath),u=To(),[p,m]=g(!1),f=yo(e.projectId,p),b=y(null),v=y({setAutoCleanupEnabled:T=>{},setSttKeyConfigured:T=>{},setAvailableSttProviders:T=>{},updateAudioPrefsIfChanged:T=>{},refreshStatus:()=>{}}),x=Co({rpc:t,setAutoCleanupEnabled:T=>v.current.setAutoCleanupEnabled(T),setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,setSttKeyConfigured:T=>v.current.setSttKeyConfigured(T),setAvailableSttProviders:T=>v.current.setAvailableSttProviders(T),updateAudioPrefsIfChanged:T=>v.current.updateAudioPrefsIfChanged(T)}),w=Io({rpc:t,mountedRef:x.mountedRef,composerProviderId:n?.providerId,composerFamilyId:n?.familyId,selectedProviderId:f.selectedProviderId,setSelectedProviderId:f.setSelectedProviderId,selectedModelId:f.selectedModelId,setSelectedModelId:f.setSelectedModelId,userManuallySelectedModel:f.userManuallySelectedModel,savedLlmSettings:x.savedLlmSettings,onModelsRealtimeRefresh:x.refreshStatus,onErrorNotice:T=>u.flashStatusNotice(T)}),I=Eo({rpc:t,mountedRef:x.mountedRef,projectId:e.projectId,activeThreadId:a,sttProvider:f.sttProvider,setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,setInputText:f.setInputText,refreshStatus:x.refreshStatus,flashStatusNotice:u.flashStatusNotice,startSession:e.startSession});v.current.setAutoCleanupEnabled=w.setAutoCleanupEnabled,v.current.setSttKeyConfigured=I.setSttKeyConfigured,v.current.setAvailableSttProviders=I.setAvailableSttProviders,v.current.updateAudioPrefsIfChanged=I.updateAudioPrefsIfChanged,v.current.refreshStatus=x.refreshStatus;let S=Ro({rpc:t,mountedRef:x.mountedRef,composer:o,navigate:s,projectId:e.projectId,activeThreadId:a,inputText:f.inputText,setInputText:f.setInputText,outputText:f.outputText,setOutputText:f.setOutputText,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,resultHistoryIdRef:f.resultHistoryIdRef,updateResultHistoryId:f.updateResultHistoryId,selectedPresetId:f.selectedPresetId,setSelectedPresetId:f.setSelectedPresetId,selectedToneId:f.selectedToneId,setSelectedToneId:f.setSelectedToneId,targetLanguage:f.targetLanguage,setTargetLanguage:f.setTargetLanguage,customPrompt:f.customPrompt,setCustomPrompt:f.setCustomPrompt,activeProvider:w.activeProvider,activeModelId:w.activeModel?.id,setSettingsOpen:l.setSettingsOpen,setActiveTab:l.setActiveTab,setPendingLoadEntry:l.setPendingLoadEntry,flashStatusNotice:u.flashStatusNotice,flashInsertNotice:u.flashInsertNotice}),A=I.isStarting||I.isRecording||I.isTranscribing||S.isRefining;return R(()=>{m(A)},[A]),R(()=>{w.loadAvailableModels()},[w.loadAvailableModels]),{rpc:t,visibility:d,nav:l,notices:u,draft:f,sync:x,models:w,voice:I,actions:S,customPromptInputRef:b}}function Wt(e){ee();let t=fs(e),[o,n]=g(!1),[i,s]=g(null),d=nt({onCopied:()=>t.notices.flashStatusNotice("Selected text copied to clipboard!"),onCopyFailed:()=>t.notices.flashStatusNotice("Failed to copy to clipboard.",3e3)}),a=h(()=>{t.nav.setSettingsOpen(!1),t.voice.updateAudioPrefsIfChanged(fe()),t.sync.loadStudioSettings(),t.sync.refreshStatus(),t.models.loadAvailableModels()},[t.models,t.nav,t.sync,t.voice]),l=h(v=>{if(!(v.ctrlKey||v.metaKey))return;let x=v.key.toLowerCase();x==="k"?(v.preventDefault(),t.nav.setSettingsOpen(!1),t.nav.setActiveTab("studio"),t.draft.setSelectedPresetId(C.custom),setTimeout(()=>t.customPromptInputRef.current?.focus(),0)):x==="enter"&&!t.nav.settingsOpen&&t.nav.activeTab==="studio"&&(v.preventDefault(),t.actions.handleRefineRef.current())},[t.actions.handleRefineRef,t.customPromptInputRef,t.draft,t.nav]);if(e.projectId&&!t.visibility.showInProjects)return r(qn,{pluginId:e.pluginId,headerActions:e.headerActions,reenablingProjectTab:o,reenableError:i,onReenable:()=>{e.pluginId&&(n(!0),s(null),qe(e.pluginId,{showInProjects:!0}).catch(v=>s(v instanceof Error?v.message:"Could not update plugin settings.")).finally(()=>n(!1)))}});let{activeProvider:u,activeModel:p,providerOptions:m}=t.models,f=ne.find(v=>v.id===t.draft.selectedToneId)?.label??t.draft.selectedToneId,b=!!(!t.actions.isRefining&&t.draft.inputText.trim()&&p&&(t.draft.selectedPresetId!==C.custom||t.draft.customPrompt.trim()));return c("div",{className:"ds-container",onKeyDown:l,children:[r("style",{children:_e}),r(Yn,{projectId:e.projectId,settingsOpen:t.nav.settingsOpen,activeTab:t.nav.activeTab,headerActions:e.headerActions,onSelectTab:v=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen&&a(),t.nav.setActiveTab(v)},onToggleSettings:()=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen?a():t.nav.setSettingsOpen(!0)}}),t.nav.pendingLoadEntry?r(Kn,{onCancel:()=>t.nav.setPendingLoadEntry(null),onConfirm:()=>t.actions.applyHistoryEntryToStudio(t.nav.pendingLoadEntry)}):null,t.nav.settingsOpen?r(ho,{rpc:t.rpc,pluginId:e.pluginId,onBack:a}):t.nav.activeTab==="history"?c("div",{className:"ds-history-tab-panel",children:[r(Fn,{rpc:t.rpc,projectId:e.projectId,onLoadIntoStudio:v=>{t.draft.inputText.trim()||t.draft.outputText.trim()?t.nav.setPendingLoadEntry(v):t.actions.applyHistoryEntryToStudio(v)},onInsertIntoComposer:t.actions.insertTextIntoComposer,onOpenSettings:()=>t.nav.setSettingsOpen(!0),onStatusNotice:t.notices.flashStatusNotice}),r(jt,{className:"ds-panel-foot ds-history-foot",insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice})]}):c("div",{className:"ds-studio-workspace",children:[c("main",{className:"ds-stage",children:[r(Xn,{dictationError:t.voice.dictationError,showMissingKeyBanner:!!(oe(t.draft.sttProvider)&&!t.voice.sttKeyConfigured&&!t.voice.dictationError),modelErrorMessage:u?.error||t.models.modelsLoadError,sttProvider:t.draft.sttProvider,onSwitchToSystemStt:()=>t.voice.handleSttProviderChange("system")}),r(Jn,{inputText:t.draft.inputText,isCopiedInput:t.actions.isCopiedInput,onChange:t.draft.setInputText,onPaste:()=>void t.actions.handlePasteInput(),onCopy:()=>void t.actions.handleCopyInput(),onClear:t.actions.handleClearDraft,onContextMenu:d.handleContextMenu}),r("div",{className:"ds-pipeline-bridge","aria-hidden":"true",children:r("span",{className:"ds-pipeline-chip",children:Nt(t.draft.selectedPresetId,f,t.draft.targetLanguage)})}),r(Qn,{outputText:t.draft.outputText,showDiff:t.actions.showDiff,diffTokens:t.actions.diffTokens,isCopiedOutput:t.actions.isCopiedOutput,insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice,lastUsedModel:t.actions.lastUsedModel,onSetShowDiff:t.actions.setShowDiff,onReplaceInput:t.actions.handleReplaceInput,onCopy:()=>void t.actions.handleCopyOutput(),onClear:t.actions.handleClearResult,onChange:t.draft.setOutputText,onContextMenu:d.handleContextMenu})]}),r(Zn,{sttProvider:t.draft.sttProvider,sttModel:t.draft.sttModel,sttKeyConfigured:t.voice.sttKeyConfigured,visibleSttOptions:t.voice.visibleSttOptions,isCurrentSttAvailable:t.voice.isCurrentSttAvailable,isStarting:t.voice.isStarting,isRecording:t.voice.isRecording,isTranscribing:t.voice.isTranscribing,recordingSeconds:t.voice.recordingSeconds,audioLevel:t.voice.audioLevel,onToggleDictation:()=>void t.voice.handleToggleDictation(),onSttProviderChange:t.voice.handleSttProviderChange,onSttModelChange:t.voice.handleSttModelChange,selectedPresetId:t.draft.selectedPresetId,selectedToneId:t.draft.selectedToneId,targetLanguage:t.draft.targetLanguage,customPrompt:t.draft.customPrompt,customPromptInputRef:t.customPromptInputRef,isRefining:t.actions.isRefining,canRefine:b,onSelectPreset:t.draft.setSelectedPresetId,onSelectTone:t.draft.setSelectedToneId,onTargetLanguageChange:t.draft.setTargetLanguage,onCustomPromptChange:t.draft.setCustomPrompt,providerOptions:m,selectedGroupedModelValue:u&&p?Oe(u.id,p.key||p.id):"",hasAnyModels:m.some(v=>v.models.length>0),isLoadingModels:t.models.isLoadingModels,lastUsedModel:t.actions.lastUsedModel,autoCleanupEnabled:t.models.autoCleanupEnabled,activeModelSummary:p?p.label||p.id:u?.displayName??"",onModelChange:t.models.handleGroupedModelChange,onRefreshModels:()=>t.models.loadAvailableModels({refresh:!0}),onToggleAutoCleanup:t.models.handleToggleAutoCleanup,onRefine:()=>void t.actions.handleRefine(),onInsertIntoComposer:()=>t.actions.insertTextIntoComposer(t.draft.outputText||t.draft.inputText),hasInputOrOutput:!!(t.draft.inputText||t.draft.outputText),hasOutput:!!t.draft.outputText})]}),r(ot,{menu:d.menu,menuRef:d.menuRef,onCopy:()=>void d.handleCopySelection()})]})}var Pc=Qt(e=>{ee(),e.composer.customize({id:"draft-studio-mic",actions:[{id:"draft-studio-mic",component:An}]}),e.slots.navPanel?.({id:se,title:"Draft Studio",icon:"Sparkles",path:se,component:Wt}),e.slots.projectTab?.({id:Ye,label:"Draft Studio",icon:"Sparkles",order:50,global:!1,header:"custom",detachable:!0,component:Wt,detachedPlaceholder:Ao}),e.slots.settingsSection?.({id:"draft-studio-visibility",title:"Where Draft Studio Appears",description:"Choose whether Draft Studio appears inside projects and in chat composers.",component:dt}),e.slots.commandPaletteAction?.({id:"open-draft-studio",title:"Draft Studio: Open Canvas",isAvailable:()=>!0,run:t=>{if(ht("studio"),typeof t.toPluginPanel=="function"){t.toPluginPanel(se);return}t.navigate?.(`/${se}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-history",title:"Draft Studio: Open History",isAvailable:()=>!0,run:t=>{if(ht("history"),typeof t.toPluginPanel=="function"){t.toPluginPanel(se,{subPath:Se});return}t.navigate?.(`/${se}/${Se}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-project",title:"Draft Studio: Open in This Project",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&typeof t.toProject=="function"&&t.toProject(t.projectId,{tabId:Ye})}})});export{se as DRAFT_STUDIO_PANEL_PATH,Ye as DRAFT_STUDIO_PROJECT_TAB_ID,Pc as default};
