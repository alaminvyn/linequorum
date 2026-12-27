export function Brand({ small = false }: { small?: boolean }) {
  return <span className={'brand' + (small ? ' brand-small' : '')}><img src="/brand/logo.svg" alt="" />LineQuorum<span>.</span></span>;
}

export function FlowArtwork() {
  return <svg className="flow-art" viewBox="0 0 520 285" fill="none" aria-hidden="true">
    <defs>
      <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0v28" stroke="#afcaab" strokeOpacity=".13"/></pattern>
      <linearGradient id="fade" x2="490" gradientUnits="userSpaceOnUse"><stop stopColor="#d2e2c3" stopOpacity="0"/><stop offset=".55" stopColor="#d2e2c3" stopOpacity=".62"/><stop offset="1" stopColor="#d2e2c3" stopOpacity=".3"/></linearGradient>
      <linearGradient id="gridFade" x2="510" gradientUnits="userSpaceOnUse"><stop stopColor="white" stopOpacity="0"/><stop offset=".55" stopColor="white"/></linearGradient>
      <mask id="fadeGrid"><rect width="520" height="285" fill="url(#gridFade)"/></mask>
    </defs>
    <rect width="520" height="285" fill="url(#grid)" mask="url(#fadeGrid)"/>
    {[26, 39, 53, 67, 81, 95, 109].map((y, index) => <g key={y} stroke="url(#fade)" strokeWidth=".9" opacity={1 - index * .05}>
      <path d={'M 0 ' + y + ' H 141 C 215 ' + y + ' 244 133 322 133 H 530'}/>
      <path d={'M 0 ' + (285-y) + ' H 141 C 215 ' + (285-y) + ' 244 153 322 153 H 530'}/>
    </g>)}
    <path d="M35 143H520" stroke="#eac49b" strokeWidth="1.25" strokeDasharray="4 6" opacity=".72"/>
    <circle cx="334" cy="143" r="54" stroke="#cbe0c4" opacity=".16"/>
    <circle cx="334" cy="143" r="39" stroke="#cbe0c4" opacity=".32"/>
    <circle cx="334" cy="143" r="18" fill="#32584c" stroke="#d6ac84" strokeWidth="1.3"/>
    <path d="m328 143 4 4 8-9" stroke="#f3d4b0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="149" cy="67" r="4" fill="#b2c7a9"/><circle cx="174" cy="211" r="3" fill="#b2c7a9"/>
    <circle cx="464" cy="143" r="4" fill="#d9a579"/>
    <rect x="435" y="35" width="8" height="8" rx="1" fill="#95b29d" opacity=".75"/>
    <path d="M416 224h12m-6-6v12M227 28h10m-5-5v10" stroke="#c7d9be" opacity=".46"/>
  </svg>;
}
