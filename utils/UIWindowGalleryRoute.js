'use strict';
// Rota opcional; não altera o estado do jogo nem roda no loader headless.
(function(){if(typeof location==='undefined'||typeof location.replace!=='function'||typeof URL==='undefined')return;const q=new URLSearchParams(location.search);if(q.get('bmUI')!=='gallery')return;const next=new URL('ui-gallery.html',location.href);q.delete('bmUI');next.search=q.toString();location.replace(next.href);})();
