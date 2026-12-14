const orbitCSS = `
:host{all:initial;position:fixed!important;z-index:2147483646!important;display:block!important;color-scheme:dark;direction:ltr}
*{box-sizing:border-box}
.panel,.launcher{font:12px/1.45 system-ui,-apple-system,"Malgun Gothic",sans-serif;color:#e9edf8;background:#11192a;border:1px solid #55637c;border-radius:15px;box-shadow:0 10px 36px #03061350;overflow:hidden}
.panel{height:100%;display:flex;flex-direction:column;position:relative}
button,input,textarea,select{font:inherit;color:inherit}
button{border:0;background:transparent;cursor:pointer;border-radius:6px}
button:hover,button:focus-visible{background:#a8c4ff21}
button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #9cd9ff;outline-offset:-2px}
header,footer{display:flex;align-items:center;gap:6px;padding:6px 10px;flex:none}
header{height:39px;border-bottom:1px solid #354058;cursor:move;user-select:none;touch-action:none}
header strong{font-size:15px;letter-spacing:.06em} .orbitIcon{color:#9ce3de;font-size:21px}
header small{color:#adb8d0} .spacer{flex:1} header button{font-size:17px;min-width:27px}button[aria-pressed=true]{background:#325260;color:#a8fff2}
.sky{position:relative;flex:1;min-height:0;overflow:hidden;isolation:isolate;background-color:#101828;background-image:radial-gradient(ellipse at 30% 70%,#23345280,transparent 75%),radial-gradient(1px 1px at 17px 25px,#91a0b2 75%,transparent),radial-gradient(1px 1px at 64px 16px,#67728a 74%,transparent);background-size:auto,91px 83px,141px 103px;cursor:grab;touch-action:none;user-select:none}
.sky:active{cursor:grabbing}.world{position:absolute;left:50%;top:50%;width:0;height:0;transform-origin:0 0}
.node{position:absolute;display:flex;align-items:center;gap:7px;transform:translate(-50%,-50%);width:max-content;max-width:148px;text-align:left;line-height:1.25;padding:5px 7px;color:#e1e9f6;text-shadow:0 1px 3px #050910}
.star{width:11px;height:11px;border-radius:50%;background:#506078;border:1px solid #99a8bd;flex:none}
.node.open .star{background:var(--c);box-shadow:0 0 7px var(--c)}
.node.current .star{background:white;border:2px solid var(--c);outline:1px solid white;outline-offset:3px;box-shadow:0 0 9px var(--c)}
.copy{display:grid;min-width:0;gap:3px}.name,.desc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}.desc{font-size:10px;color:#bdc8d9}
.group{border:1px solid color-mix(in srgb,var(--c) 65%,transparent);border-radius:15px;background:#19253a;color:var(--c);font-weight:650;max-width:200px}
.halo{pointer-events:none;position:absolute;border:1px dashed color-mix(in srgb,var(--c) 35%,transparent);border-radius:32px;background:color-mix(in srgb,var(--c) 5%,transparent)}
footer{height:32px;border-top:1px solid #313e55;color:#b4c2d6;font-size:10px}footer button{font-size:13px;color:#e0e7f5}
.grip{position:absolute;bottom:0;right:0;width:13px;height:13px;cursor:nwse-resize;touch-action:none;background:repeating-linear-gradient(135deg,transparent 0 3px,#9aaac0 4px 5px);clip-path:polygon(100% 0,100% 100%,0 100%)}
.nw{left:0;top:0;right:auto;bottom:auto;transform:rotate(180deg)}
.launcher{padding:8px 14px;white-space:nowrap;display:flex;align-items:center;gap:8px}.sheet{overscroll-behavior:contain;position:absolute;inset:0;z-index:2;overflow:auto;background:#141d2f;padding:12px;display:grid;align-content:start;gap:8px}
.sheet h3{font:600 15px system-ui;margin:0}.sheet label{display:grid;gap:3px;color:#cdd7e5}
.sheet :is(input,textarea,select){width:100%;background:#0d1524;border:1px solid #465572;border-radius:6px;padding:5px 8px}.sheet input[type=color]{padding:2px;width:65px}
.sheet textarea{resize:vertical}.actions{display:flex;gap:5px;align-items:center}.actions button,.restore{border:1px solid #53637c;padding:5px 8px}.save{background:#34685f}.danger{color:#ffb6ba}
.tip{position:absolute;left:8px;bottom:37px;max-width:94%;background:#26344b;border-radius:7px;padding:5px 8px;pointer-events:none}
.welcome{position:absolute;inset:0;z-index:4;padding:16px 18px;overflow:auto;overscroll-behavior:contain;background:#131e32;color:#edf4ff;word-break:keep-all}
.welcome strong{color:#9ce3de;font-size:14px}
.welcome h2{margin:6px 0;font-size:17px;line-height:1.4}
.welcome p{margin:7px 0;line-height:1.55;color:#cedbed}
.welcome small{display:block;font-size:11px;color:#b2c4db;margin-top:9px}
.choices{display:flex;flex-wrap:wrap;gap:7px;margin-top:14px}
.choices button{flex:1 1 135px;padding:8px 4px;border:1px solid #63809c;font-weight:600;background:#243653}
.choices .enableSync{background:#9ce3de;color:#102135;border-color:#9ce3de}
.choices button:hover{filter:brightness(1.12)}
.choices button:disabled{opacity:.65}
.sheet{grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere}
.sheet .actions{flex-wrap:wrap}
.sheet button:disabled{opacity:.5;cursor:default}
.historyMark{font-size:14px;color:var(--c)}
.flowBar,.historyRow{display:flex;align-items:center;gap:8px;justify-content:space-between}
.flowBar button,.historyRow button,.apply{padding:6px 9px;white-space:nowrap;border:1px solid #4d6480}
.flowTitle{font-weight:650;font-size:14px;color:#c9f6ea}
.flowText{color:#e1ebfb;line-height:1.55}
.targets{display:grid;gap:5px;grid-template-columns:minmax(0,1fr)}
.target,.historyRow{padding:9px;background:#1c2b43;border-radius:8px;text-align:left}
.target:hover{background:#293f60}
.muted{color:#adbed4;font-size:11px;line-height:1.55}
.historyInfo{flex:1;min-width:0}
.notice{color:#ffce97}
.notice:empty{display:none}
[hidden]{display:none!important}
`;
