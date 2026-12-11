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
[hidden]{display:none!important}
`;
