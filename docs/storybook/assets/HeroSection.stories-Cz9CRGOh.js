import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{n as t}from"./iframe-BFEUu5h2.js";import{t as n}from"./jsx-runtime-DclU3Yl9.js";var r,i,a;function o(){return(o=e((()=>{r=t(),i=n(),a=({subtitle:e,slides:t})=>{let[n,a]=(0,r.useState)(0);(0,r.useEffect)(()=>{let e=setInterval(()=>{a(e=>(e+1)%t.length)},5e3);return()=>clearInterval(e)},[t.length]);let o=t[n];return(0,i.jsxs)(i.Fragment,{children:[(0,i.jsx)(`style`,{children:`
        .hero-section {
          position: relative;
          min-height: 100vh;
          overflow: hidden;
        }
        .hero-slide {
          position: absolute;
          inset: 0;
          opacity: 0;
          transition: opacity 0.8s ease-in-out;
        }
        .hero-slide--active {
          opacity: 1;
        }
        .hero-slide__image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .hero-slide__overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
        }
        .hero-content {
          position: relative;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 2rem;
          text-align: center;
        }
        .hero-content__subtitle {
          color: #a0c4ff;
          font-size: 0.9rem;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          margin-bottom: 1rem;
        }
        .hero-content__title {
          color: #fff;
          font-size: clamp(2.5rem, 6vw, 5rem);
          font-weight: 800;
          line-height: 1.1;
          margin-bottom: 1.5rem;
          letter-spacing: -0.02em;
        }
        .hero-content__description {
          color: rgba(255, 255, 255, 0.7);
          font-size: 1.1rem;
          line-height: 1.8;
          max-width: 600px;
          margin: 0 auto 2rem;
        }
        .hero-indicators {
          display: flex;
          gap: 0.5rem;
        }
        .hero-indicator {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.7);
          background: transparent;
          cursor: pointer;
          padding: 0;
          transition: background 0.3s;
        }
        .hero-indicator--active {
          background: #fff;
        }
      `}),(0,i.jsxs)(`section`,{id:`home`,className:`hero-section`,children:[t.map((e,t)=>(0,i.jsxs)(`div`,{className:`hero-slide${t===n?` hero-slide--active`:``}`,children:[(0,i.jsx)(`img`,{src:e.imagePath,alt:``,className:`hero-slide__image`}),(0,i.jsx)(`div`,{className:`hero-slide__overlay`})]},e.imagePath)),(0,i.jsxs)(`div`,{className:`hero-content`,children:[(0,i.jsx)(`p`,{className:`hero-content__subtitle`,children:e}),(0,i.jsx)(`h1`,{className:`hero-content__title`,children:o.title}),(0,i.jsx)(`p`,{className:`hero-content__description`,children:o.description}),(0,i.jsx)(`div`,{className:`hero-indicators`,role:`tablist`,"aria-label":`Slide indicators`,children:t.map((e,t)=>(0,i.jsx)(`button`,{role:`tab`,"aria-selected":t===n,"aria-label":`Slide ${t+1}`,className:`hero-indicator${t===n?` hero-indicator--active`:``}`,onClick:()=>a(t)},e.imagePath))})]})]})]})}})))()}var s,c,l;function u(){return(u=e((()=>{o(),s={title:`Components/HeroSection`,component:a,parameters:{layout:`fullscreen`}},c={args:{subtitle:`UMINO Seisaku Inc.`,slides:[{imagePath:`/v2/img/1920x1080/01.jpg`,title:`Hi-Tech Design`,description:`We support your business strategy by information technology.`},{imagePath:`/v2/img/1920x1080/02.jpg`,title:`Hi-Tech Design`,description:`We support your business strategy by information technology.`}]}},l=[`Default`]})))()}u();export{c as Default,l as __namedExportsOrder,s as default};