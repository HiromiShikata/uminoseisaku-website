import{t as e}from"./react.UyxZTsXv.js";import{t}from"./jsx-runtime.QyZh6a2Y.js";var n=e(),r=t(),i=({subtitle:e,slides:t})=>{let[i,a]=n.useState(0);n.useEffect(()=>{let e=setInterval(()=>{a(e=>(e+1)%t.length)},5e3);return()=>clearInterval(e)},[t.length]);let o=t[i];return r.jsxs(r.Fragment,{children:[r.jsx(`style`,{children:`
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
      `}),r.jsxs(`section`,{id:`home`,className:`hero-section`,children:[t.map((e,t)=>r.jsxs(`div`,{className:`hero-slide${t===i?` hero-slide--active`:``}`,children:[r.jsx(`img`,{src:e.imagePath,alt:``,className:`hero-slide__image`}),r.jsx(`div`,{className:`hero-slide__overlay`})]},e.imagePath)),r.jsxs(`div`,{className:`hero-content`,children:[r.jsx(`p`,{className:`hero-content__subtitle`,children:e}),r.jsx(`h1`,{className:`hero-content__title`,children:o.title}),r.jsx(`p`,{className:`hero-content__description`,children:o.description}),r.jsx(`div`,{className:`hero-indicators`,role:`tablist`,"aria-label":`Slide indicators`,children:t.map((e,t)=>r.jsx(`button`,{role:`tab`,"aria-selected":t===i,"aria-label":`Slide ${t+1}`,className:`hero-indicator${t===i?` hero-indicator--active`:``}`,onClick:()=>a(t)},e.imagePath))})]})]})]})};export{i as HeroSection};