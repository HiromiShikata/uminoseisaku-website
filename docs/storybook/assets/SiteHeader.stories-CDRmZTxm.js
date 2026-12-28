import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./jsx-runtime-DclU3Yl9.js";var n,r;function i(){return(i=e((()=>{n=t(),r=({navigationItems:e})=>(0,n.jsxs)(n.Fragment,{children:[(0,n.jsx)(`style`,{children:`
        .site-header {
          position: fixed;
          top: 0;
          width: 100%;
          box-sizing: border-box;
          background-color: rgba(0, 0, 0, 0.85);
          backdrop-filter: blur(10px);
          z-index: 100;
          padding: 1rem 2rem;
          display: flex;
          justify-content: space-between;
          gap: 1rem;
          align-items: center;
        }
        .site-header > nav {
          min-width: 0;
        }
        .site-header__logo {
          color: #fff;
          font-size: 1.5rem;
          font-weight: 700;
          letter-spacing: 0.1em;
        }
        .site-header__nav-list {
          display: flex;
          gap: 2rem;
          flex-wrap: wrap;
          list-style: none;
          margin: 0;
          padding: 0;
        }
        .site-header__nav-link {
          color: #fff;
          text-decoration: none;
          font-size: 0.9rem;
          letter-spacing: 0.05em;
          transition: color 0.2s;
        }
        .site-header__nav-link:hover {
          color: #a0c4ff;
        }
        @media (max-width: 600px) {
          .site-header {
            box-sizing: border-box;
            flex-direction: column;
            align-items: flex-start;
            gap: 0.5rem;
            padding: 0.75rem 1rem;
          }
          .site-header > nav {
            width: 100%;
          }
          .site-header__nav-list {
            flex-wrap: wrap;
            gap: 0.25rem 1rem;
          }
        }
      `}),(0,n.jsxs)(`header`,{className:`site-header`,children:[(0,n.jsx)(`div`,{className:`site-header__logo`,children:`UMINO`}),(0,n.jsx)(`nav`,{children:(0,n.jsx)(`ul`,{className:`site-header__nav-list`,children:e.map(e=>(0,n.jsx)(`li`,{children:(0,n.jsx)(`a`,{href:e.href,className:`site-header__nav-link`,children:e.label})},e.href))})})]})]})})))()}var a,o,s;function c(){return(c=e((()=>{i(),a={title:`Components/SiteHeader`,component:r,parameters:{layout:`fullscreen`}},o={args:{navigationItems:[{label:`Home`,href:`#home`},{label:`About`,href:`#about`},{label:`Pricing`,href:`#pricing`},{label:`Work with`,href:`#work`},{label:`Contact`,href:`#contact`}]}},s=[`Default`]})))()}c();export{o as Default,s as __namedExportsOrder,a as default};