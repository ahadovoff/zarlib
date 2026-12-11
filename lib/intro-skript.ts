// Kirish videosi kerakmi — sahifa chizilishidan OLDIN hal qilinadi (app/layout.tsx <head>).
// Bosh sahifa ("/") yoki kirish sahifasi ("/kirish", varaqda faqat bir marta) TO'LIQ ochilganda: yangi varaq, manzil kiritish, F5. "Orqaga" (back_forward) va
// prefers-reduced-motion da chiqmaydi. ?intro=1 — har doim chiqadi (sinash uchun).
// Komponent 6 soniyada ishga tushmasa (JS yuklanmasa) — qatlam o'zi olib tashlanadi.
export const INTRO_HEAD_SCRIPT = `(function(){try{
var d=document.documentElement;
var p=location.pathname;
if(p!=="/"&&p!=="/kirish")return;
var force=/[?&]intro=1(&|$)/.test(location.search);
if(p==="/kirish"&&!force){try{if(sessionStorage.getItem("zarlib-intro"))return;sessionStorage.setItem("zarlib-intro","1")}catch(e){return}}
var t="navigate";try{var n=performance.getEntriesByType("navigation")[0];if(n)t=n.type}catch(e){}
var kam=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!force&&(t==="back_forward"||kam))return;
d.classList.add("intro-on");
setTimeout(function(){if(!window.__zarlibIntro)d.classList.remove("intro-on")},6000);
}catch(e){}})()`
