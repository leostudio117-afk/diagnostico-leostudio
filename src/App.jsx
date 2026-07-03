import { useState, useEffect, useRef, useCallback } from "react";

/* ─── WEBHOOK ───
   URL del webhook de n8n que inserta el resultado del diagnóstico en Supabase
   (tabla diagnostico_resultados). El proyecto aún no usa variables de entorno (.env),
   por eso se define aquí como constante. Si más adelante se adopta .env, mover a
   VITE_DIAGNOSTICO_WEBHOOK_URL y leer con import.meta.env. */
const DIAGNOSTICO_WEBHOOK_URL = "https://n8n.srv949327.hstgr.cloud/webhook/diagnostico-resultado";

/* URL del webhook de n8n que genera la propuesta comercial personalizada con IA.
   Es un webhook NUEVO e independiente del de captura (arriba). Recibe el mismo
   payload snake_case y debe responder JSON: { titulo, secciones: [{ titulo, contenido }], cta }.
   Mismo criterio que arriba: constante mientras el proyecto no adopte .env. */
const PROPUESTA_WEBHOOK_URL = "https://n8n.srv949327.hstgr.cloud/webhook/diagnostico-propuesta";

/* Tiempo máximo de espera para la generación de la propuesta (ms). Pasado este
   límite se aborta el fetch y se muestra el respaldo por WhatsApp.
   Medido en producción: la generación tarda ~30 s (modelo LLM en n8n), por eso
   45 s de margen. Si se optimiza el workflow (modelo más rápido / menos tokens),
   puede bajarse. */
const PROPUESTA_TIMEOUT_MS = 45000;

const WHATSAPP_PROPUESTA_URL = "https://wa.me/524433999809?text=Hola%20LeoStudio%2C%20complet%C3%A9%20el%20diagn%C3%B3stico%20digital%20y%20quiero%20recibir%20mi%20propuesta%20personalizada.";

/* ─── LOGO ─── */
const LOGO_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFAAAABeCAYAAAC0G5PdAAAaHklEQVR42u19e3xU1b3v97fW3rNnJjOTdwzvEJBHUNGjIqjHBIsgPlo8dqLFUus51b6vrbc++hzm9rS951Z7W6/tqVhPq7aKjFURH/hAElDRIqICwQiCBDCBTJ4zmZn9WOt3/5hEUwsICBwQ11/5TPbM7P1dv+d3/X6/IRwlq7y8PHRK1c1DgwWV5YFgkbRzWc7Zuzo3bl/4XkvLC10AMPPc33+7suz071hW4RCt3PW227vOtruWN799/zNvbvnzbgCIRlkmEqQGf3Y0ukgmEvXqcNw3HWGcKBaLUUNDnQAaDDctpg0rP/2SgsCQWsMInBTwl1pCmFAqB0/ZYNaO1l5SKXtdNtf1+Mo3rro7mx1pfG76738RCY38ps8IIWsn4Tjp1kyuY1FLy7I7Gtf+YDMz05SJ3yqpHHJ2/YZtf7x/y5bnevYE7DEDYAwxgdo6EW883wP4/ddHlddWjh//xWFlkRMjwjCrDCMwxRBWrWUVTwz4S+B6GTBrmEYQAJDOtHak+nbcdv+S2l9cct4904YNOfuvBcEhQzwvA5+vEH2Ztr7Onub5Dz4581ZmprkXL7+zuGjcJdt3rbxuybIvPH44QDzMADJFoxCDblpOP+dXE4oLRk+wfCVlrFxDSKMrY3d2tSXf2PTy2vhmALhg2q9PqqyYdkMwUPblgkAF2W7KAUMYht8wjSB6Ui2bdu1aNfet1qXvnjf5x8sKw6NOydrdtiEtyzSCaGt/7d6/LDn3mrFjLwx95ozfbQ/6yyLbW1fe/NDTF/+f2trlRmPjdO+oB3Cw3amdduuEYaVnzgsGyucY0j/RbxWTECaIBABAs4LrpuG46XbXST/f07ftzoefmbP83DNj48aM+OyC0sLxta7Xp7R2BSCU5QsbjpvCrq51X048Mev+f/v8hhcLI1Vn5uxOJcnUAX+ZuWPXC3+4f0ndtVdcvOyOkZXnfsPx0rRtZ+PXH33uX35/KG0iHR7w8qoyevSlJ5xz0i3zQwVD5wUDZQVau/CUzQA0BusyQAQSUlokpR+eyiLdt3Pt7o6N31uyvP75uZc0/qyibPIPlHI8Zs/QrLUh/RDCFK27X/nSg0/OXHRt/VvNoeCQkY6b1kKY2pCW+U7Ls+crznRWD5/5uhCmcpw0b9357JSlK65dG40+KBOJ+g/fx38/gAwmAvHlMxdfUlZy0gMVJdUh29VQysn/nz14XhZKu5qIxAe3wGBmBkEDgiwzLDyVQ3fPlrvuXTzluisvXvb9IRVTfu56GQ+sDWatDRnQSueMlraGM4kMb8QJ/7yWSGjNHltmRHSn3m3+r4dOPvPa6FvNgUDpENMIUnvH+sZ7F59VF4uxiMdJA0wAHTSI8pA6ixiL+ZgvT6n++jdLisb/RpB4c3dH81PdPW+/mM0lV+eyyW2Om7ZBVBSwSnwMBrPq30cCERGBBAHkqpwmIl0UqT5jQnV05n2Lp10zZsTs8uLImKmuyioiIZV24DPDMGXokgeW1N50YtWcoUWR6jM8lWWtHQ4Fh1YUFY57M2CVFIdDwyfaTo/n84Wri4smPvVf956+Y2zlheWd6Xl9H+eZDyWAVIc6eU/jNVxYPM574vm5P1iz4f8tLCwes5lIdklh9Lhe37ae1NbXevt2rOrL7k5aZuEoQ1o+hs5r8d/pNBGghedm3Eh4ZNWE6isuuPfRM6+aOObKzwcDFRVK5bQgKZSyVSQ0orBq2MxI84bbf1R+wtk3mEbA0Fpr0ywgsDKVdlPh0LDJnpt1/Fax9FS6ff3b9z5/3lk/v33M6Dltm7Y+vDOGmGhE4wFLonEoHUa8cbpXU3N15bjhsyadMubKnxkyOM2yCsOGDEIIAwBDaRe23aNtp7tFsSNABbR3K0QAwcxkk255cc05X5yz6q6dbSt+Uhj+0iIiwf1Ay5zdrYsiVdcL/6hfZrK7HgwFJ8/LqU72VJZMIzAlZ3d1qHxcKQGQZUQmAoSiwhNP8rzctwB8CbXzBRrj+ogD+EFsVR6ae+lDt4QLhn8tFBxSCuB9W+folB5kq0lKQ0ZCI6qUdqG185GmmIjMvuwu74SSU+el0jvau3q3bC4KV4113BQTCdLaUQWBSmP8mMtuaO9svq+s+KR5IBLKy8HyFQ01zdBQ18sAggTAENIXAhim9FcZRmA4ADPeKNyDeX7xsWxe7XIjkSB14Tl3n/uV+hWvDK2Y8kO/VVRqOz2e7XSrvMdlAbDRv1kGAMnMcNw07w94g5yTdL2MPqFk8re1dos0e4PfKx03xcFgxb8mU+u6MrndPVKYUkOzECZMIwhm3b8ZAsw6ee5psVOCwcoTJBkVZ5x8ywiA8wH/EQKQFkVZxhune5fPeuxr1aNmLo8UDK/J5ro8z8txHiiSeTu2N6kSdCBBAIFIaVtYVqFZGB5ZplQOA59PJEipnA4Fh5SWhcZNddz0Nin9AIPxvqPK74MgA1k7ubFq+KzrfWYIUvrMirKaSgBoik6iIwBgTCyKsqhPkLpi9jM/HVF53n8ahl/mnB5NREYemMOUSIPArFhrlz8MPjOE0jaXl07+iSED4z2VBdHA8+WvFSRlOtvm5Ozu8YWRUV/M2V1M9PGs2AEBWFu73ADiuj5Bau6lK387rPKcHynteEo5ECQFjsgi+rDHHvDaStlUHBlTbvkiltbuh8wDgyBIeVkqLzn5CiktH8Dken1eqqO5FQBqEhv4wDd1P71sFFHUJ0hNmDCvdOrE6+8sLa653HZ6PYY26IiTOvuwlaw5r9q0R0tKZIAAeMrRli8setPb3737ofrxwEYnH1QfWGZi7A2wmpoooQGY3wBFRCoB4LIZf/1seenJvw4XjBhtO90ewEcVeB/Y1r3LC7MCg0FCaCktkct1LgOanFgtG/FGOmCSYU8A0uBEO07ApRcsPKcsMuF7oeDQOYa0kLM7FZEwcJSBdyCCKoUps7kkkj0bfwcATRWJg0rnjL9XZ8bZ428KDa+ecWskNLIzZ3f6fWb4bL+/ZErAKoHt9GrHTYNISBzTi7QgU+zufuOXT6/86msfhyccbPg5Gk2Il5p/mSIhXi8Kj75l5NCzv1MUqZ4iyPBydrcNaCYS4liGjllr0ygQXb2b1y98YsbN+VcThyYXbmpKcAwx8dtN/7a6MDRupZDmicxquOWLSMsMG0IYQmnn2JY9ItLa5YC/pKxm7BdrScvnlq24qTcaXSSbmhKHxgt/QPUAs2vvOaM4Uj1ZGKY/l0lOLikad5XfKg70hwl0LMui3yql7t4tWzZtf2RW48s/2BxDTMRxYPkw7YuamtQEqu+3DZddkIhWlJ7+7z4zNJbZo2MbPPQz4doLWCVGd+87W5re/uO0mZfdmozH5wMHAOJe7VlTU4LqE6ROqf5axdWXvfpY9YiLFwX9peOYPfFJAC+fmQgjZ3e6JUXjqqtHXfaHeJx0LDb/4/OBA/TU9DN/NenkmnnPlBaNn2Y73Z5SNh3OVO2/ySZKpWwvGCifWFFy2soFfzply4HYQ7En1U0k6tUF03590onVly4rDI88MZtLegCMTxp4H6iygs8IcSQ8ci4A1OyO0kGpcAwxMX8++OzTYkNHDZ+5NBQcekLO7vLyQfMndxFAmhVJYU0C8tnXwQBITdH5REQ0duRF9xdFxgyzne6jGjxmzQzmj/05YAiSIFDgoAPpaJRFIkHq8lmPfb289OTanN3pHu2SZxpBksIkzUoDzMxa4yAAFSThen0qY7f/HgDq6/efpeq/kCmRgJ5a892S4sJxcaUczcxHcbpGzKzR2bOpy3FSmYJAhRDCR5avUBBJGmCf91f+ACKlHJ1O7Vh3oJmJAIBYbYMEiEeOmnVNYWhkqasy/We2R6/q+swQE8kdr22865KeVMuzStltXT2bXnK9rOMzw2DWvL8WULPHllVklpeddjsAUVMT5QOwnwAzExHJay5//c2iSPUEx0kd9Tkvg9lnFFA62/pGR2fTg7bb07Kx5cmVk0bNuXhE5T//Uhr+wP4H/AwiwUo5tLnlkTOeeeH6NYOzsX2yMdHoIklE6sLzfntawF820XUzxwRhQCBy3DSHgsMmRwpGTc7ZHRgxZLptOz1b0tlWVRgeLfa/4oCgmZXfX2oUFoybGovx2tbH10jkS1D2rcLFxdUCAIrCE2YErBIwWOEYWUSCHCelbadLCTLgMwus4kj1xOLCEyPM3j5T1T1IIREAny80LR4nPaP6dL0/7xczZpyuAcDyFU7rDyuPqWC5v75GMhhau2w7KZ0/GaQDlWhpO726rGTSVV+4tOGO+gSpaJTFR4EorqgXCoAQwhqntTewEccwWUViX8epHyGFQmtHDauY+s25lyy/M5EgFatdvs9oRDAYI0deXCiFcUL+sJo/kena/sohs5a23eMOqZh6XXTW4zfGG6d70ejeQzoBAGOG1UWEMEKsFYiOY/w+CGsM18t4ZaUn/eKCsxecmkiQisVY7BXAoFnqE0JKzp/oHe8I5isddA4FgUpZWV5zMwBMatozLmIvofmniyG0dtkwCk4FgCsekmqvAHalNvZp5dr5wptPseuXQg2ActmuBwDg859Xcq8Abm17vltr1SNIfiqAH3YqpHMAULN7LyrMzNTauiajoLbnK+dJfwocwNAkSMJvFU0HgEkVe5YsMX9+ntZXbnaDIJmvB/t05aUPGlL4DQDYULMXANHQAADIZNsbNXugT73w34HoKdvdN53V2KABYGf7a8+nM20ZIXwSn7qSfHIMYldlNgMAGvZMsoo44gwAq9b+uFVpJymEAeZP1ZhA5GmHstndKwCgaW82cMDkTRg6JywgInk2l49rNWZmbUi/TPft3NXS+fSzACGR2DO1JYD5BABW+Wg/iKw8gMe5GSTSUlro6n3n9jVrFvRcd50298Ytilj/HyHjBEkkJcCfuhFmoZTNheHRc4YPn1myYAG5+fLmPUlgP4IBwyogIjPfrna8CyAJ18twcWTMmTPPuu2ZKSd/e3hj43QvVsv/AKJoasqX9geD5eWmEaL80SB9SiiQEDmnUxUXVp8+eeK3Xrqw7u7aeCN5i/LU1vv4iHwZA5NllUzwmQUA8meCzHzcx9QEIXN2twoFK0dUD5257PILH/9ufYIUM7/vaAXqAIDY5yu8SJABhibNWkvpI0HmcZ8bEwlpu2ktpSVGDan91VWfe/EeIjLykXI/fT/1tNjYU8dfs840gwZrj/3+ErOrd0taksEBf0nYU85xT7Qya49I6oC/zPfe7leW/OWxc+ZEo0wCgJgwes7tkfAIvyEtw7KKzO7eLa9s2rp4bp5YoHxaeJwvv1ViSGn6Mrn27NCKKZdGZz/9k0SClPjcjIfuCljFs7t63uno7t26cnvbyq/9IVFzdnGkqtvvLy30lKPpOHUqzKxNswCp9I4NO1ob/z1nd3daZjjgumm3ODz65trTfj7WSOd2/+ytdxP/a2fHa31vv/1AcsB8GkZogiADRI7Od1wej/YPwvOyqjBSdWJyW1Pju9ufvGPcmKv+b0nRiV8oKBhiVg6d8g2x7IVvbFm+6sZtb7/9QJKZ6era5X6AyTT8ISGOd4KVoLVHUvp9lRWnL+x205n7Fp81t3X36v9tSAtBX+lsATDl+2SZiIirAA/9xSIfJeHHSzzouCmvODymdPLoK24hEBY9Nev77R3rngsEysYJgDhf2p/P9Rr636iUk+F9sFqf1HLfvRhD6aosR8IjvvZP464tY2bq7N76U6XsfywiqqioYwBwvb5d+aaaPbWWCuzqeP0drV2m4yDxG2jojoRGlIwcOXsOESFpv7O2J/Xu6n8AsKZmPgNAZ7plk213c772hN/XWiFMuF4m3ZPa9hchDOLjhHxlMIgkhwuGfA4An2hOcTt6mh/5BwDj8TgDhBUv391su6kWQ/qJ83NJwAwtpQ+el21J9W5vyKv4caLJTKS0Q6YvfBowyl9V1+Bs3Lb4zj0erC+Kagk0ObbTs0wKX/80IYAoP3NAaXv7+q1/fcN1064QBjEfB1JIIK1dCGGWnzX5ysp4PK537Himc4+eNtFfI9zR2Xyf7fYQIW8rOX9OAO25Pb29TZ2uym02pIXj4QyFAGLWkML0RQoqi4B8Q9KeAUzUq1iMxdMvXtvY3fvuassXJoZ+v7TBUVkDAGy7+zlBBnDcnCUTmDU7jufl/cUG3mevHABu733rR66XIUEGDxwam6YfANCV2nRvJtcOASk+6WEhM1iQhNZeX0furfa8v9hHs2EiUa+iUZZLl3/5md2d6+/1WyUGAI9Zg2AMA0BPNX7l1e7Utkctq1Bwf03tJxlDIUwobbeuX393Mu884/vOcRMJ6FiMxZuv/O6b7Z3r3wj4S/yul/FMI1BzSvUXywGm7duW3tCT2t5rGEHBrPgTrL1aCpMdJ/UKAJV3tB9JEhAjPh9N7Q+l1zXdM7uju/l1yxc2CoKVoaqqz57HDKx882db29pXXwvWQgif+qSqMhGR62WoN7Nt4WBH+5HdSI1o5Bhi4oHkf6S2ta1eOLRs8qiSwrEnAzxyzhWVf4jF2Fjwp1PWjRo6PVRSOP5cT9kefcyZXEdhEK0sMyy6e99pfvDJWd9jZq6vP0kD+/mgccR1DDHR1bWm58+PnTt307YnrhLCrPjsZx78bjw+X8ei7Fv01Owb25KvLQ34iozBHvuTAJ8gqbX2KNnz1vcBuIN76Q4wjWCKxUD9HTz+GdNu/0yXs375mjVDcszzedKk+uJpk+JrIwXDRjhueq8NO9zfGnWMuF83ECg3t7etvHfh4+df/eERKQf1EPuaFj7rnLvqxlZdtFxKU2m95/EAUvjgKfuo7sfrTxvcQKDUbEuubbjv0bNmx2LsxOPgwVUKH0cKKBpdJAZPORoYn1R/4dLbRgytvSHndCrC4CE9BGYPmVxHKhIaEfa8LB+NtBizYiFMbfkK5a7km0uXvnRxNJnsSDOrfxhYe4hvPj94+4UXzrAuPPuP64vCVVX9UyYHJE35zJB8+91HflxaPGlWeVHNuRm7Qx+5yW8fvTRrbRoBobWLZPeGWx9Ycv7NBNKMn4g9TfM4xDee353W1jWZXZ1rv6e1S0JIHqwUQvhQGK7OrG+6r74vuytjyuA+WlP5SEue8vsiIpfrSL7b8vTsB5acfyMzM0PT3kahHPKdH2hKeXL51Q939mz+m2mE5UADIwHQ2oPyssE1b/26tS255iYhpOiviP9w3AU6gkXvzNrzWyUy3de6a3PL4plLGr+0NBZjI+/r9t71eVhUp6GhQQCE3r7tv2H2MIi1Js0uHC+9BWB65NnLf9vR1bzK8kXk4C5RIgHPs7XjpJCfMMmHEzgGkQr4y4zu3i0b1m9ZWLts1ffWXnf6nWY8Tt5HfflhAbCxcboCGDu2PPNEb9+ODkP6JTNrIiGyuU7d0dH0Wn5XCcmuN39oOykQxEDzN0tpwfHSre/tXv0HwwhggNA99H5Wq/zcBZ9sa3/1zw8vu/qcl179SXM0ukguWPPV/Zrqe7iMNy+KslyzZUGP6/StktIPBrs+M0JZO/lS45ofvhWLsYjFtHhyxVeWp/p2rPWZITEwNEKQAdbqvbWb7prfl9llS+kTh5pzZGjl9xXJbK6jvWX7c1/482PnzOvqeq0nFouJA/mhgsPm/TbkG1PI1ZlNzEoZ0i+zdgc6OzbeBFCeLmuAAAiO3fsokczzikRakGTH61u3Y8fzOx2n5w1TBsD4eFLYf3bTDwwrv69IdvZsenntxv8865Hn6xfmy9Y0xeMHNnzscIcPTCTSAatAel4fte1e/ZXHV1y9KhbTIpGoV/mpkYyM27nW8zIQJIiQT9rT6R2PAUy2k3qxP97mg7dziiWZZBoFUrPWPjMik10bV/3xr6fO+Nubt22trV1u5IesHfiPEhw2AAc6e7RyqpJdm1/ZvP2p8x5+9rK7o9FFcmCYw8B0DKW8nZ7KgplhGgWiJ93SvHbzHU8DxLbb+6qnHRxsfQ6z9ny+QnLcVG7be8/fSSDdl23vXd+84EoAfbW1sY/1Ay2HbbDOwNi87W0rf7RwzYyWweneh6917D6ltAuf4dfMWnamNn1/27bGHADkcp2tnpdFPiXkAwGOQUIF/KVGb3p723utL/3L4yuuXv8/5rV/tbt36/1rmha0HOzg2SOpwnhxTbyFSLw/1GxP10iDTSksbfkiZlv76t889mz9I9dd96oJAMpzvA9+MoP3FzwlpY8sX8RIdjUtW/f276c+vuLqVVOn3ub1pFs6PZV9BWBqeL8O4ygGEGBi1rTHGSwNDfmJIQXVUwL+ErFj10u/WPjkBd+JRlk2Ny9hADCtQECIgUpZ+sg0DCDtt0qk4/Zld+568ZY/PfxPM1atvW1bNLrI9/LL/zOb7Gq6oTfV0gIQ19U16GMAQOK9ik5dnQZAGbu9dOuOp+c+8HjdD/KSShqoA8AUsEqrTCOAgdrtPfrXPP+o/b4iQSREsnvDYxs3JaY8+MTM/2BmAmIikah3AOCJhnn3PLXyX58HgAP1uEfUBu4XUdsvlYuXXfFT4O9nt36zoo4bQWz5XqjL127z4IwGnD/d0oKkYZlh6Xp96E5tfinZ3fzzx56rfwLIj64n+vtsIv8dQh+q7OaomM7GYKqPJkQ8PsAxxsSGGvCpY68p9/vLLnK9DIMhGHnQCCRMMygMYYl0pk2nM+8t7ejZ9LsB4GIxFojPR3wP3nV/xjkdcwASiJHAIF6xTsTj5NVftPSHkYLhhY6bcqQwfNLwQwqfcNwU+jKtWzN256O729fe++xL33q9Xyqpvn7wRhz+ddTNB4xGF8l4Yrp3+ewnLhlaftb1ACCl5bPtbtfLJjfbbm9Db9+7ixc/d+UKANkBiWtqShARqQ+yjSO1+UcXF0wMYErNjSeMGzvnlVCgMtOX3b3adXv/luxufnHZquvXA3AHM+Cogz7Uankg6/8DwjkR10GgngsAAAAASUVORK5CYII=";

/* ─── SVG ICONS ─── */
const Icons = {
  marketing: (color = "#6C5CE7", size = 24) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" fill={`${color}12`} />
      <path d="M8 12l-2 2V9l6-3 6 3v5l-2-2" />
      <circle cx="12" cy="14" r="2" fill={color} />
    </svg>
  ),
  automation: (color = "#0984E3", size = 24) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="8" height="6" rx="1.5" fill={`${color}10`} />
      <rect x="14" y="12" width="8" height="6" rx="1.5" fill={`${color}10`} />
      <path d="M10 9h4" /><path d="M6 12v3h8" />
      <circle cx="6" cy="9" r="1" fill={color} />
      <circle cx="18" cy="15" r="1" fill={color} />
    </svg>
  ),
  operations: (color = "#00B894", size = 24) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1.5" fill={`${color}10`} />
      <rect x="14" y="3" width="7" height="7" rx="1.5" fill={`${color}10`} />
      <rect x="3" y="14" width="7" height="7" rx="1.5" fill={`${color}10`} />
      <rect x="14" y="14" width="7" height="7" rx="1.5" fill={`${color}10`} />
      <path d="M10 6.5h4M6.5 10v4M17.5 10v4M10 17.5h4" />
    </svg>
  ),
  diamond: (color = "#6C5CE7", size = 18) => {
    const h = Math.round(size * 1.18);
    return (
      <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`} xmlns="http://www.w3.org/2000/svg">
        <image href={LOGO_SRC} width={size} height={h} preserveAspectRatio="xMidYMid meet" />
      </svg>
    );
  },
  check: (color = "#6C5CE7", size = 18) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  arrow: (color = "#636E72", size = 16) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  star: (color = "#6C5CE7", size = 14) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke="none">
      <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
    </svg>
  ),
};

const areaIcons = { marketing: Icons.marketing, automatizacion: Icons.automation, gestion: Icons.operations };

/* ─── QUESTIONS ─── */
const questions = [
  { id: 1, area: "marketing", label: "Marketing y Clientes", question: "¿Cómo consigues nuevos clientes actualmente?", options: [
    { text: "Boca en boca y recomendaciones únicamente", score: 1 }, { text: "Tengo redes sociales pero sin estrategia clara", score: 2 },
    { text: "Publico contenido regular y hago algo de publicidad", score: 3 }, { text: "Tengo un sistema de captación con métricas y seguimiento", score: 4 }] },
  { id: 2, area: "marketing", label: "Marketing y Clientes", question: "¿Tu negocio tiene presencia en Google (Maps, Business)?", options: [
    { text: "No, no estoy registrado en ningún lado", score: 1 }, { text: "Sí pero no lo he actualizado ni optimizado", score: 2 },
    { text: "Sí, con fotos, horarios y respondo reseñas", score: 3 }, { text: "Sí, lo uso como canal activo de captación", score: 4 }] },
  { id: 3, area: "marketing", label: "Marketing y Clientes", question: "¿Cómo mides si tu marketing está funcionando?", options: [
    { text: "No lo mido, voy por intuición", score: 1 }, { text: "Veo los likes y seguidores de vez en cuando", score: 2 },
    { text: "Reviso métricas básicas (alcance, clics, leads)", score: 3 }, { text: "Tengo dashboards con costo por cliente y ROI", score: 4 }] },
  { id: 4, area: "marketing", label: "Marketing y Clientes", question: "¿Tienes un sitio web o landing page para tu negocio?", options: [
    { text: "No tengo nada en línea", score: 1 }, { text: "Tengo una página pero está desactualizada", score: 2 },
    { text: "Tengo un sitio funcional con información clara", score: 3 }, { text: "Tengo un sitio optimizado que genera leads o ventas", score: 4 }] },
  { id: 5, area: "automatizacion", label: "Automatización", question: "¿Cuántas tareas repetitivas haces manualmente cada semana?", options: [
    { text: "Casi todo es manual (copiar datos, enviar mensajes, etc.)", score: 1 }, { text: "Algunas cosas las tengo medio automatizadas", score: 2 },
    { text: "Uso herramientas que me ahorran tiempo en varias áreas", score: 3 }, { text: "Mis procesos clave corren solos o con mínima intervención", score: 4 }] },
  { id: 6, area: "automatizacion", label: "Automatización", question: "¿Cómo gestionas la comunicación con tus clientes?", options: [
    { text: "Todo por WhatsApp personal, sin orden", score: 1 }, { text: "Uso WhatsApp Business con respuestas rápidas", score: 2 },
    { text: "Tengo un CRM o sistema donde registro interacciones", score: 3 }, { text: "Tengo flujos automáticos de seguimiento y nurturing", score: 4 }] },
  { id: 7, area: "automatizacion", label: "Automatización", question: "¿Usas inteligencia artificial en algún proceso de tu negocio?", options: [
    { text: "No, ni sé por dónde empezar", score: 1 }, { text: "He probado ChatGPT para algunas cosas puntuales", score: 2 },
    { text: "Uso IA regularmente para contenido o análisis", score: 3 }, { text: "Tengo IA integrada en procesos operativos del negocio", score: 4 }] },
  { id: 8, area: "automatizacion", label: "Automatización", question: "¿Cómo manejas la información y datos de tu negocio?", options: [
    { text: "En libretas, hojas sueltas o de memoria", score: 1 }, { text: "En Excel o Google Sheets sin mucha estructura", score: 2 },
    { text: "Tengo un sistema organizado con reportes periódicos", score: 3 }, { text: "Mis datos alimentan decisiones en tiempo real", score: 4 }] },
  { id: 9, area: "gestion", label: "Operaciones Digitales", question: "¿Cómo manejas documentos importantes (facturas, recibos, contratos)?", options: [
    { text: "Todo en papel, carpetas físicas o desordenado", score: 1 }, { text: "Escaneo o guardo archivos pero sin organización real", score: 2 },
    { text: "Tengo carpetas digitales organizadas por categoría", score: 3 }, { text: "Mis documentos se procesan y clasifican automáticamente", score: 4 }] },
  { id: 10, area: "gestion", label: "Operaciones Digitales", question: "¿Cómo controlas tu inventario o catálogo de servicios?", options: [
    { text: "No tengo control real, cuento a ojo", score: 1 }, { text: "Llevo un registro básico en Excel o papel", score: 2 },
    { text: "Uso un sistema pero no siempre está actualizado", score: 3 }, { text: "Tengo control en tiempo real con alertas y reportes", score: 4 }] },
  { id: 11, area: "gestion", label: "Operaciones Digitales", question: "¿Tienes visibilidad clara de cómo va tu negocio en cualquier momento?", options: [
    { text: "No, tengo que revisar muchas cosas para saberlo", score: 1 }, { text: "Más o menos, pero me toma tiempo reunir la info", score: 2 },
    { text: "Tengo algunos reportes que reviso periódicamente", score: 3 }, { text: "Tengo un dashboard o sistema que me muestra todo en tiempo real", score: 4 }] },
  { id: 12, area: "gestion", label: "Operaciones Digitales", question: "¿Cómo tomas decisiones importantes en tu negocio?", options: [
    { text: "Por instinto y experiencia personal", score: 1 }, { text: "Pregunto a conocidos o busco en internet", score: 2 },
    { text: "Reviso datos básicos antes de decidir", score: 3 }, { text: "Analizo métricas, tendencias y escenarios antes de actuar", score: 4 }] },
];

/* ─── AREA CONFIG ─── */
const areaConfig = {
  marketing: { name: "Marketing y Generación de Clientes", color: "#6C5CE7", recommendations: {
    low: "Tu negocio depende de canales pasivos. Con una estrategia de contenido semanal, una landing optimizada y campañas en Google Ads segmentadas podrías empezar a generar leads de forma predecible.",
    mid: "Tienes presencia pero sin sistema. Una estrategia de contenido estructurada junto con campañas en Google Ads y Meta bien segmentadas multiplicaría tus resultados.",
    high: "Tu marketing digital está sólido. El siguiente nivel es optimizar costo por adquisición, escalar con automatización de seguimiento y activar remarketing inteligente." } },
  automatizacion: { name: "Automatización y Procesos", color: "#0984E3", recommendations: {
    low: "Estás operando en modo manual. Con flujos automatizados puedes liberar horas semanales: respuestas automáticas, seguimiento de clientes, y procesamiento de información sin intervención.",
    mid: "Ya usas herramientas pero no están conectadas entre sí. Integrar tus sistemas con flujos inteligentes y bots especializados te daría un salto operativo inmediato.",
    high: "Tienes buen nivel de automatización. El siguiente paso es IA aplicada: asistentes virtuales entrenados con tus datos (RAG) y bots que ejecutan tareas complejas por ti." } },
  gestion: { name: "Operaciones y Gestión Digital", color: "#00B894", recommendations: {
    low: "Tu operación depende de procesos manuales y dispersos. Digitalizar el manejo de documentos, inventario y reportes te daría visibilidad y control inmediato.",
    mid: "Tienes estructura parcial. Automatizar el procesamiento de documentos, crear dashboards de negocio y conectar tus sistemas te daría claridad total para decidir mejor.",
    high: "Tu operación es sólida. El siguiente nivel es inteligencia de negocio: reportes automáticos, alertas inteligentes y asistentes que respondan preguntas sobre tus datos." } },
};

const getLevelLabel = (pct) => {
  if (pct <= 25) return { label: "Crítico", color: "#E74C3C", bg: "#ffeaea" };
  if (pct <= 50) return { label: "En desarrollo", color: "#E67E22", bg: "#fff5e6" };
  if (pct <= 75) return { label: "Competente", color: "#0984E3", bg: "#e8f4fd" };
  return { label: "Avanzado", color: "#00B894", bg: "#e6fff8" };
};

/* ─── RADAR CHART ─── */
const RadarChart = ({ data, size = 220 }) => {
  const cx = size / 2, cy = size / 2, r = size * 0.34;
  const areas = Object.entries(data);
  const n = areas.length;
  const angleStep = (2 * Math.PI) / n;
  const getPoint = (i, val) => {
    const angle = -Math.PI / 2 + i * angleStep;
    const dist = (val / 100) * r;
    return { x: cx + dist * Math.cos(angle), y: cy + dist * Math.sin(angle) };
  };
  const labels = ["MKT", "AUTO", "OPS"];
  const colors = ["#6C5CE7", "#0984E3", "#00B894"];

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <linearGradient id="rg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6C5CE7" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#00B894" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="rs" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6C5CE7" /><stop offset="50%" stopColor="#0984E3" /><stop offset="100%" stopColor="#00B894" />
        </linearGradient>
      </defs>
      {[25, 50, 75, 100].map((lvl) => (
        <polygon key={lvl} points={Array.from({ length: n }, (_, i) => { const p = getPoint(i, lvl); return `${p.x},${p.y}`; }).join(" ")}
          fill="none" stroke="rgba(108,92,231,0.07)" strokeWidth="1" />
      ))}
      {areas.map((_, i) => { const p = getPoint(i, 100); return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(108,92,231,0.05)" strokeWidth="1" />; })}
      <polygon points={areas.map(([, d], i) => { const p = getPoint(i, d.pct); return `${p.x},${p.y}`; }).join(" ")}
        fill="url(#rg)" stroke="url(#rs)" strokeWidth="2.5" strokeLinejoin="round" style={{ filter: "drop-shadow(0 2px 8px rgba(108,92,231,0.15))" }} />
      {areas.map(([, d], i) => { const p = getPoint(i, d.pct); return <circle key={i} cx={p.x} cy={p.y} r="5" fill="#fff" stroke={colors[i]} strokeWidth="2.5" />; })}
      {labels.map((lbl, i) => { const p = getPoint(i, 122); return (
        <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle"
          style={{ fontSize: 10, fontFamily: "'Outfit', sans-serif", fontWeight: 700, fill: colors[i], letterSpacing: "0.06em" }}>{lbl}</text>
      ); })}
    </svg>
  );
};

/* ─── CONFETTI ─── */
const Confetti = ({ active }) => {
  const canvasRef = useRef(null);
  const particles = useRef([]);
  const frame = useRef(null);
  useEffect(() => {
    if (!active || !canvasRef.current) return;
    const c = canvasRef.current, ctx = c.getContext("2d");
    c.width = c.offsetWidth; c.height = c.offsetHeight;
    const cols = ["#6C5CE7", "#0984E3", "#00B894", "#F39C12", "#a29bfe", "#74b9ff", "#55efc4", "#fdcb6e"];
    particles.current = Array.from({ length: 80 }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height - c.height,
      w: Math.random() * 8 + 4, h: Math.random() * 3 + 2,
      color: cols[Math.floor(Math.random() * cols.length)],
      vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3 + 2,
      rot: Math.random() * 360, vr: (Math.random() - 0.5) * 8, opacity: 1,
    }));
    const run = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      let alive = false;
      particles.current.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.vy += 0.05;
        if (p.y > c.height * 0.8) p.opacity -= 0.02;
        if (p.opacity <= 0) return;
        alive = true;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.rot * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, p.opacity); ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (alive) frame.current = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(frame.current);
  }, [active]);
  if (!active) return null;
  return <canvas ref={canvasRef} style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 9999 }} />;
};

/* ─── PROPUESTA: helpers ─── */
/* Normaliza la respuesta del webhook a { titulo, secciones: [{titulo, contenido}], cta }.
   Tolera variantes comunes de n8n: respuesta envuelta en array, campos en inglés,
   o un texto único (que se convierte en una sola sección). Devuelve null si no hay
   contenido legible — el caller lo trata como error. */
const intentaParsearJson = (s) => {
  try { return JSON.parse(String(s).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")); }
  catch { return null; }
};

const normalizarPropuesta = (raw) => {
  let d = Array.isArray(raw) ? raw[0] : raw;
  if (typeof d === "string") d = intentaParsearJson(d) ?? { texto: d };
  if (!d || typeof d !== "object") return null;
  /* Respuesta cruda de la API de Claude reenviada tal cual por n8n:
     { content: [{ type: "text", text: "{...json de la propuesta...}" }] } */
  if (Array.isArray(d.content)) {
    const txt = d.content.find((c) => c && typeof c.text === "string")?.text;
    if (txt) return normalizarPropuesta(intentaParsearJson(txt) ?? { texto: txt });
    return null;
  }
  const src = d.propuesta && typeof d.propuesta === "object" ? d.propuesta : d;
  if (Array.isArray(src.secciones) && src.secciones.length) {
    const secciones = src.secciones
      .map((s) => ({ titulo: s.titulo || s.heading || "", contenido: s.contenido || s.content || s.body || "" }))
      .filter((s) => String(s.contenido).trim());
    if (secciones.length) return { titulo: src.titulo || null, secciones, cta: src.cta || null };
  }
  const texto = [src.texto, src.text, src.propuesta, src.output].find((t) => typeof t === "string" && t.trim());
  if (texto) return { titulo: src.titulo || null, secciones: [{ titulo: "", contenido: texto }], cta: src.cta || null };
  return null;
};

/* Renderiza texto de una sección: separa párrafos por doble salto de línea y
   convierte bloques de líneas "- " / "• " en listas. */
const Parrafos = ({ text, color = "#4A5459" }) =>
  String(text).split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b, i) => {
    const lineas = b.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lineas.length > 1 && lineas.every((l) => /^[-•*]\s/.test(l))) return (
      <ul key={i} style={{ margin: "0 0 14px", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 7 }}>
        {lineas.map((l, j) => <li key={j} style={{ fontSize: 14, color, lineHeight: 1.65 }}>{l.replace(/^[-•*]\s/, "")}</li>)}
      </ul>
    );
    return <p key={i} style={{ fontSize: 14, color, lineHeight: 1.7, margin: "0 0 14px" }}>{b}</p>;
  });

/* Loading state de la propuesta: anillo giratorio con el diamante LeoStudio
   pulsando al centro, mensajes de progreso rotativos y un esqueleto del
   documento que se está "escribiendo". */
const PropuestaLoading = () => {
  const msgs = [
    "Analizando tus 12 respuestas…",
    "Comparando marketing, automatización y gestión…",
    "Identificando tu oportunidad prioritaria…",
    "Redactando tu propuesta ejecutiva…",
  ];
  const [msgIdx, setMsgIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMsgIdx((p) => (p + 1) % msgs.length), 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 36, animation: "fiu 0.5s ease both" }}>
      <div style={{ position: "relative", width: 96, height: 96, marginBottom: 26 }}>
        <svg width="96" height="96" viewBox="0 0 96 96" style={{ position: "absolute", inset: 0, animation: "spn 1.1s linear infinite" }}>
          <defs><linearGradient id="plg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#6C5CE7" /><stop offset="100%" stopColor="#0984E3" /></linearGradient></defs>
          <circle cx="48" cy="48" r="42" fill="none" stroke="rgba(108,92,231,0.08)" strokeWidth="6" />
          <circle cx="48" cy="48" r="42" fill="none" stroke="url(#plg)" strokeWidth="6" strokeLinecap="round" strokeDasharray="70 194" />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", animation: "plse 1.8s ease-in-out infinite" }}>
          {Icons.diamond("#6C5CE7", 30)}
        </div>
      </div>
      <h2 style={{ fontFamily: "'Outfit'", fontSize: 20, fontWeight: 800, color: "#2D3436", textAlign: "center", letterSpacing: "-0.02em", margin: "0 0 8px" }}>
        Generando tu propuesta personalizada
      </h2>
      <p key={msgIdx} style={{ fontSize: 14, color: "#6C5CE7", fontWeight: 600, textAlign: "center", margin: "0 0 30px", minHeight: 22, animation: "fiu 0.45s ease both" }}>
        {msgs[msgIdx]}
      </p>
      <div style={{ width: "100%", maxWidth: 480, padding: 26, background: "rgba(255,255,255,0.72)", borderRadius: 20, border: "1px solid rgba(108,92,231,0.08)", boxShadow: "0 2px 14px rgba(0,0,0,0.025)" }}>
        {[["46%", 0], ["100%", 1], ["92%", 2], ["78%", 3], ["58%", 4], ["100%", 5], ["84%", 6]].map(([w, i]) => (
          <div key={i} style={{ width: w, height: i === 0 ? 16 : 11, borderRadius: 6, background: i === 0 ? "rgba(108,92,231,0.16)" : "rgba(108,92,231,0.08)", marginBottom: i === 0 ? 18 : 11, animation: `plse 1.6s ease-in-out ${i * 0.18}s infinite` }} />
        ))}
      </div>
      <p style={{ fontSize: 12, color: "#B2BEC3", marginTop: 18 }}>Esto toma alrededor de medio minuto — vale la pena la espera</p>
    </div>
  );
};

/* ─── MAIN ─── */
export default function App() {
  const [screen, setScreen] = useState("welcome");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [animating, setAnimating] = useState(false);
  const [direction, setDirection] = useState("next");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [contactName, setContactName] = useState("");
  const [showConfetti, setShowConfetti] = useState(false);
  const [ready, setReady] = useState(false);
  const [ripples, setRipples] = useState([]);
  const webhookSent = useRef(false); // evita enviar el diagnóstico al webhook más de una vez
  const [propuesta, setPropuesta] = useState(null); // propuesta normalizada, cacheada tras la primera generación
  const [propStatus, setPropStatus] = useState("loading"); // estado de la pantalla propuesta: loading | ok | error

  useEffect(() => { setTimeout(() => setReady(true), 100); }, []);

  const addRipple = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rip = { x: e.clientX - rect.left, y: e.clientY - rect.top, id: Date.now() };
    setRipples((p) => [...p, rip]);
    setTimeout(() => setRipples((p) => p.filter((r) => r.id !== rip.id)), 600);
  };

  const handleAnswer = (qid, opt, e) => {
    addRipple(e);
    setAnswers((p) => ({ ...p, [qid]: opt }));
    setDirection("next"); setAnimating(true);
    setTimeout(() => {
      if (currentQ < questions.length - 1) { setCurrentQ((p) => p + 1); }
      else { setShowConfetti(true); setScreen("results"); setTimeout(() => setShowConfetti(false), 4000); }
      setAnimating(false);
    }, 400);
  };

  const goBack = () => {
    if (currentQ > 0) { setDirection("prev"); setAnimating(true); setTimeout(() => { setCurrentQ((p) => p - 1); setAnimating(false); }, 400); }
  };

  const calc = () => {
    const a = { marketing: [], automatizacion: [], gestion: [] };
    questions.forEach((q) => { if (answers[q.id]) a[q.area].push(answers[q.id].score); });
    const res = {};
    Object.keys(a).forEach((k) => {
      const s = a[k], t = s.reduce((x, y) => x + y, 0), m = s.length * 4;
      const pct = m > 0 ? Math.round((t / m) * 100) : 0;
      res[k] = { total: t, max: m, pct, level: pct <= 25 ? "low" : pct <= 62 ? "mid" : "high", scores: s };
    });
    const gt = Object.values(res).reduce((x, r) => x + r.total, 0);
    const gm = Object.values(res).reduce((x, r) => x + r.max, 0);
    return { areas: res, globalPct: Math.round((gt / gm) * 100) };
  };

  /* Envía el resultado del diagnóstico al webhook de n8n (que lo inserta en Supabase)
     al entrar a la pantalla de resultados. Fire-and-forget: no bloquea el render y
     cualquier error se traga en el catch para no romper la experiencia del usuario. */
  useEffect(() => {
    if (screen !== "results" || webhookSent.current) return;
    webhookSent.current = true;
    const { areas, globalPct } = calc();
    const payload = {
      contact_name: contactName,
      business_name: businessName,
      business_type: businessType,
      answers: questions.map((q) => ({
        id: q.id,
        area: q.area,
        question: q.question,
        answer: answers[q.id]?.text ?? null,
        score: answers[q.id]?.score ?? null,
      })),
      marketing_pct: areas.marketing.pct,
      automatizacion_pct: areas.automatizacion.pct,
      gestion_pct: areas.gestion.pct,
      global_pct: globalPct,
    };
    (async () => {
      try {
        await fetch(DIAGNOSTICO_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch (err) {
        console.error("No se pudo enviar el diagnóstico al webhook:", err);
      }
    })();
  }, [screen]);

  /* Pide la propuesta personalizada al webhook de n8n. Independiente del webhook
     de captura (que no se toca). Timeout de 15 s vía AbortController: pasado el
     límite (o ante cualquier error) se muestra el respaldo por WhatsApp. La
     propuesta se cachea: volver a entrar no vuelve a generar. */
  const solicitarPropuesta = async () => {
    setScreen("propuesta");
    if (propuesta) { setPropStatus("ok"); return; }
    setPropStatus("loading");
    const { areas, globalPct } = calc();
    const payload = {
      contact_name: contactName,
      business_name: businessName,
      business_type: businessType,
      answers: questions.map((q) => ({
        id: q.id,
        area: q.area,
        question: q.question,
        answer: answers[q.id]?.text ?? null,
        score: answers[q.id]?.score ?? null,
      })),
      marketing_pct: areas.marketing.pct,
      automatizacion_pct: areas.automatizacion.pct,
      gestion_pct: areas.gestion.pct,
      global_pct: globalPct,
    };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PROPUESTA_TIMEOUT_MS);
    try {
      const r = await fetch(PROPUESTA_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const p = normalizarPropuesta(await r.json());
      if (!p) throw new Error("respuesta del webhook sin propuesta legible");
      setPropuesta(p);
      setPropStatus("ok");
    } catch (err) {
      console.error("No se pudo generar la propuesta:", err);
      setPropStatus("error");
    } finally {
      clearTimeout(timer);
    }
  };

  const start = () => { if (contactName.trim()) setScreen("questions"); };

  const q = questions[currentQ];
  const areaStart = q ? questions.findIndex((x) => x.area === q.area) : 0;
  const areaTotal = q ? questions.filter((x) => x.area === q.area).length : 0;
  const posInArea = currentQ - areaStart + 1;

  const noiseStyle = `
    .nb::before { content:''; position:fixed; top:0; left:0; width:100%; height:100%; opacity:0.022;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
      background-size:256px; pointer-events:none; z-index:0; }
  `;

  const base = { width: "100%", minHeight: "100vh", background: "linear-gradient(150deg, #F8F9FF 0%, #EDEFFF 25%, #EFF7FF 55%, #F4F0FF 100%)", fontFamily: "'Plus Jakarta Sans', sans-serif", display: "flex", justifyContent: "center", position: "relative" };
  const wrap = { width: "100%", maxWidth: 540, display: "flex", flexDirection: "column", position: "relative", zIndex: 1 };

  /* ═══ WELCOME ═══ */
  if (screen === "welcome") return (
    <div className="nb" style={base}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');`}{KF}{noiseStyle}</style>
      <div style={{...wrap, padding: "48px 28px", alignItems: "center", opacity: ready ? 1 : 0, transform: ready ? "scale(1)" : "scale(0.96) translateY(16px)", transition: "all 0.9s cubic-bezier(0.16,1,0.3,1)"}}>
        <div style={{ position: "absolute", top: -100, left: "50%", transform: "translateX(-50%)", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(108,92,231,0.07) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center"}}>
          <div style={{display: "flex", alignItems: "center", gap: 8, marginBottom: 32, animation: "fiu 0.6s ease 0.2s both"}}>
            {Icons.diamond("#6C5CE7", 20)}
            <span style={{fontFamily: "'Outfit'", fontSize: 19, fontWeight: 800, color: "#6C5CE7", letterSpacing: "-0.02em"}}>LeoStudio</span>
          </div>
          <h1 style={{fontFamily: "'Outfit'", fontSize: 32, fontWeight: 800, color: "#2D3436", textAlign: "center", lineHeight: 1.15, letterSpacing: "-0.03em", margin: "0 0 16px", animation: "fiu 0.6s ease 0.35s both"}}>
            Diagnóstico Digital<br /><span style={{background: "linear-gradient(135deg,#6C5CE7,#0984E3)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"}}>de Negocio</span>
          </h1>
          <p style={{fontSize: 15, color: "#636E72", textAlign: "center", lineHeight: 1.6, maxWidth: 400, margin: "0 0 28px", animation: "fiu 0.6s ease 0.5s both"}}>
            Descubre en 4 minutos el nivel de madurez digital de tu negocio y recibe un plan de acción personalizado.
          </p>
          <div style={{display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginBottom: 32}}>
            {[{ ic: Icons.marketing, t: "Marketing y captación", d: "0.6s" }, { ic: Icons.automation, t: "Automatización de procesos", d: "0.7s" }, { ic: Icons.operations, t: "Operaciones y gestión digital", d: "0.8s" }].map(({ ic, t, d }, i) => (
              <div key={i} style={{display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: "rgba(255,255,255,0.75)", borderRadius: 20, border: "1px solid rgba(108,92,231,0.1)", color: "#2D3436", animation: `fiu 0.5s ease ${d} both`}}>
                {ic(undefined, 18)}<span style={{fontSize: 13, fontWeight: 500}}>{t}</span>
              </div>
            ))}
          </div>
          <div style={{width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 12, marginBottom: 24, animation: "fiu 0.6s ease 0.85s both"}}>
            {[["Tu nombre", contactName, setContactName], ["Nombre de tu negocio (opcional)", businessName, setBusinessName], ["Giro o industria (opcional)", businessType, setBusinessType]].map(([ph, val, set], i) => (
              <input key={i} type="text" placeholder={ph} value={val} onChange={(e) => set(e.target.value)} onKeyDown={(e) => e.key === "Enter" && start()}
                style={{width: "100%", padding: "14px 18px", borderRadius: 14, border: "1.5px solid rgba(108,92,231,0.12)", background: "rgba(255,255,255,0.75)", fontSize: 14, fontFamily: "'Plus Jakarta Sans'", color: "#2D3436", outline: "none", boxSizing: "border-box", transition: "border-color 0.2s"}} />
            ))}
          </div>
          <button onClick={start} disabled={!contactName.trim()} style={{padding: "16px 40px", borderRadius: 14, border: "none", background: "linear-gradient(135deg,#6C5CE7,#0984E3)", color: "#fff", fontSize: 16, fontFamily: "'Outfit'", fontWeight: 700, cursor: contactName.trim() ? "pointer" : "default", opacity: contactName.trim() ? 1 : 0.5, boxShadow: "0 4px 24px rgba(108,92,231,0.3)", display: "flex", alignItems: "center", animation: "fiu 0.6s ease 1s both"}}>
            Iniciar Diagnóstico <span style={{marginLeft: 8, display: "inline-flex"}}>{Icons.arrow("#fff", 16)}</span>
          </button>
          <p style={{fontSize: 12, color: "#B2BEC3", marginTop: 16, animation: "fiu 0.5s ease 1.1s both"}}>Gratuito · Sin compromiso · Resultados inmediatos</p>
        </div>
      </div>
    </div>
  );

  /* ═══ QUESTIONS ═══ */
  if (screen === "questions") {
    const sel = answers[q.id];
    const ac = areaConfig[q.area].color;
    return (
      <div className="nb" style={base}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');`}{KF}{noiseStyle}</style>
        <div style={{...wrap, padding: "24px 24px", minHeight: "100vh"}}>
          <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8}}>
            <div style={{display: "flex", alignItems: "center", gap: 5}}>{Icons.diamond("#6C5CE7", 14)}<span style={{fontSize: 12, fontFamily: "'Outfit'", fontWeight: 700, color: "#6C5CE7"}}>LeoStudio</span></div>
            <div style={{fontSize: 13, fontWeight: 600, color: "#636E72", fontFamily: "'Outfit'"}}>{currentQ + 1} / {questions.length}</div>
          </div>
          <div style={{display: "flex", alignItems: "center", gap: 8, marginBottom: 6}}>
            {areaIcons[q.area](ac, 16)}
            <span style={{fontSize: 12, fontWeight: 600, color: ac, fontFamily: "'Outfit'"}}>{q.label} — {posInArea} de {areaTotal}</span>
          </div>
          <div style={{width: "100%", height: 5, borderRadius: 3, background: "rgba(108,92,231,0.07)", marginBottom: 32, overflow: "hidden"}}>
            <div style={{height: "100%", borderRadius: 3, background: `linear-gradient(90deg,#6C5CE7,${ac})`, width: `${((currentQ + 1) / questions.length) * 100}%`, transition: "width 0.5s ease"}} />
          </div>
          <div style={{flex: 1, display: "flex", flexDirection: "column", animation: animating ? `${direction === "next" ? "sol" : "sor"} 0.35s ease forwards` : `${direction === "next" ? "sir" : "sil"} 0.4s ease forwards`}}>
            <h2 style={{fontFamily: "'Outfit'", fontSize: 22, fontWeight: 700, color: "#2D3436", lineHeight: 1.3, letterSpacing: "-0.02em", margin: "0 0 28px"}}>{q.question}</h2>
            <div style={{display: "flex", flexDirection: "column", gap: 12}}>
              {q.options.map((opt, i) => {
                const isSel = sel?.text === opt.text;
                return (
                  <button key={i} onClick={(e) => handleAnswer(q.id, opt, e)}
                    style={{display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 16, border: `1.5px solid ${isSel ? "#6C5CE7" : "rgba(108,92,231,0.12)"}`, background: isSel ? "linear-gradient(135deg,rgba(108,92,231,0.1),rgba(9,132,227,0.06))" : "rgba(255,255,255,0.7)", cursor: "pointer", textAlign: "left", transition: "all 0.25s", position: "relative", overflow: "hidden", transform: isSel ? "scale(1.01)" : "scale(1)", boxShadow: isSel ? "0 4px 16px rgba(108,92,231,0.1)" : "0 1px 4px rgba(0,0,0,0.03)", animation: `fiu 0.4s ease ${i * 0.08}s both`}}
                    onMouseEnter={(e) => { if (!isSel) { e.currentTarget.style.borderColor = "rgba(108,92,231,0.3)"; e.currentTarget.style.boxShadow = "0 2px 12px rgba(108,92,231,0.08)"; }}}
                    onMouseLeave={(e) => { if (!isSel) { e.currentTarget.style.borderColor = "rgba(108,92,231,0.12)"; e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.03)"; }}}>
                    {ripples.map((r) => <span key={r.id} style={{position: "absolute", left: r.x - 40, top: r.y - 40, width: 80, height: 80, borderRadius: "50%", background: "rgba(108,92,231,0.12)", animation: "rip 0.6s ease-out forwards", pointerEvents: "none"}} />)}
                    <div style={{width: 32, height: 32, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, fontFamily: "'Outfit'", flexShrink: 0, background: isSel ? "#6C5CE7" : "rgba(108,92,231,0.08)", color: isSel ? "#fff" : "#6C5CE7", transition: "all 0.25s"}}>
                      {String.fromCharCode(65 + i)}
                    </div>
                    <span style={{fontSize: 14, color: "#2D3436", lineHeight: 1.4, flex: 1}}>{opt.text}</span>
                    {isSel && <span style={{flexShrink: 0}}>{Icons.check("#6C5CE7", 18)}</span>}
                  </button>
                );
              })}
            </div>
          </div>
          {currentQ > 0 && <button onClick={goBack} style={{marginTop: 20, padding: "10px 0", background: "none", border: "none", color: "#636E72", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'Plus Jakarta Sans'", alignSelf: "flex-start"}}>← Pregunta anterior</button>}
        </div>
      </div>
    );
  }

  /* ═══ RESULTS ═══ */
  if (screen === "results") {
    const { areas, globalPct } = calc();
    const gl = getLevelLabel(globalPct);
    const actionsData = {
      marketing: { low: ["Activar Google Business Profile optimizado para tu zona", "Diseñar landing page con captura de leads y seguimiento", "Definir estrategia de contenido semanal para redes sociales"], mid: ["Lanzar campañas en Google Ads con segmentación estratégica", "Implementar calendario de contenido mensual con métricas", "Crear sistema de seguimiento automático de leads"], high: ["Optimizar costo por adquisición con análisis de campañas", "Escalar canales de mayor conversión con automatización", "Implementar remarketing y nurturing automatizado"] },
      automatizacion: { low: ["Mapear las 5 tareas más repetitivas y automatizarlas con flujos n8n", "Configurar bot de respuestas automáticas en WhatsApp Business", "Crear sistema básico de gestión de contactos automatizado"], mid: ["Conectar tus herramientas con flujos automatizados (n8n)", "Implementar bots que ejecuten tareas operativas por ti", "Integrar IA para generación de contenido y análisis de datos"], high: ["Crear asistente virtual RAG entrenado con los datos de tu negocio", "Automatizar reportes y alertas inteligentes de negocio", "Diseñar bots especializados para tareas complejas"] },
      gestion: { low: ["Digitalizar el manejo de documentos con procesamiento automático (OCR)", "Implementar sistema de control de inventario o catálogo digital", "Crear dashboard básico de visibilidad de negocio"], mid: ["Automatizar procesamiento y clasificación de documentos clave", "Crear dashboard de negocio con métricas en tiempo real", "Conectar sistemas dispersos en un flujo de información unificado"], high: ["Implementar asistente inteligente que responda preguntas sobre tus datos", "Automatizar alertas de inventario, ventas y operaciones críticas", "Crear sistema de inteligencia de negocio con IA"] },
    };

    return (
      <div className="nb" style={base}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');`}{KF}{noiseStyle}</style>
        <Confetti active={showConfetti} />
        <div style={{...wrap, padding: "40px 24px", alignItems: "center", maxWidth: 600}}>
          <div style={{ position: "absolute", top: -60, left: "50%", transform: "translateX(-50%)", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(108,92,231,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />
          <div style={{position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", width: "100%", animation: "sci 0.7s cubic-bezier(0.16,1,0.3,1)"}}>
            <div style={{display: "flex", alignItems: "center", gap: 8, marginBottom: 24}}>
              {Icons.diamond("#6C5CE7", 20)}
              <span style={{fontFamily: "'Outfit'", fontSize: 18, fontWeight: 800, color: "#6C5CE7"}}>LeoStudio</span>
            </div>
            <h1 style={{fontFamily: "'Outfit'", fontSize: 26, fontWeight: 800, color: "#2D3436", textAlign: "center", lineHeight: 1.2, letterSpacing: "-0.03em", margin: "0 0 4px"}}>
              {contactName}, aquí está tu<br /><span style={{background: "linear-gradient(135deg,#6C5CE7,#0984E3)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"}}>Diagnóstico Digital de Negocio</span>
            </h1>
            {businessName && <p style={{fontSize: 14, color: "#636E72", marginBottom: 20, fontWeight: 500, marginTop: 4}}>{businessName}{businessType ? ` · ${businessType}` : ""}</p>}

            {/* Score + Radar */}
            <div style={{width: "100%", padding: 28, background: "rgba(255,255,255,0.78)", backdropFilter: "blur(10px)", borderRadius: 22, border: "1px solid rgba(108,92,231,0.08)", marginBottom: 28, boxShadow: "0 4px 28px rgba(108,92,231,0.06)", display: "flex", flexDirection: "column", alignItems: "center"}}>
              <div style={{display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap", justifyContent: "center", width: "100%"}}>
                <svg viewBox="0 0 130 130" style={{width: 130, height: 130, flexShrink: 0}}>
                  <defs><linearGradient id="sg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#6C5CE7" /><stop offset="100%" stopColor="#0984E3" /></linearGradient></defs>
                  <circle cx="65" cy="65" r="55" fill="none" stroke="rgba(108,92,231,0.07)" strokeWidth="7" />
                  <circle cx="65" cy="65" r="55" fill="none" stroke="url(#sg)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(globalPct / 100) * 345.6} 345.6`} transform="rotate(-90 65 65)" style={{transition: "stroke-dasharray 1.5s cubic-bezier(0.16,1,0.3,1)"}} />
                  <text x="65" y="58" textAnchor="middle" style={{fontSize: 32, fontFamily: "'Outfit'", fontWeight: 800, fill: "#2D3436"}}>{globalPct}</text>
                  <text x="65" y="78" textAnchor="middle" style={{fontSize: 11, fontFamily: "'Plus Jakarta Sans'", fontWeight: 600, fill: "#636E72"}}>de 100</text>
                </svg>
                <div style={{flex: 1, minWidth: 180}}>
                  <div style={{display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 20, background: gl.bg, color: gl.color, fontSize: 13, fontWeight: 700, fontFamily: "'Outfit'", marginBottom: 10}}>Nivel: {gl.label}</div>
                  <p style={{fontSize: 14, color: "#636E72", lineHeight: 1.6, margin: 0}}>
                    {globalPct <= 25 ? "Tu negocio tiene un amplio margen de transformación digital. Las oportunidades son significativas y el impacto potencial es enorme."
                      : globalPct <= 50 ? "Tienes bases pero hay brechas importantes. Con las integraciones correctas podrías dar un salto operativo considerable."
                      : globalPct <= 75 ? "Tu negocio está en buen camino. El siguiente nivel es optimizar, automatizar e integrar lo que ya tienes."
                      : "Excelente madurez digital. Estás listo para estrategias avanzadas de IA y optimización predictiva."}
                  </p>
                </div>
              </div>
              <div style={{marginTop: 16}}><RadarChart data={areas} size={220} /></div>
            </div>

            {/* Area cards */}
            <div style={{width: "100%", display: "flex", flexDirection: "column", gap: 16, marginBottom: 32}}>
              {Object.entries(areas).map(([key, data], i) => {
                const cfg = areaConfig[key], lv = getLevelLabel(data.pct);
                return (
                  <div key={key} style={{padding: 22, background: "rgba(255,255,255,0.72)", backdropFilter: "blur(6px)", borderRadius: 18, border: "1px solid rgba(108,92,231,0.06)", boxShadow: "0 2px 14px rgba(0,0,0,0.025)", animation: `fiu 0.5s ease ${0.2 + i * 0.15}s both`}}>
                    <div style={{display: "flex", alignItems: "center", gap: 10, marginBottom: 14}}>
                      {areaIcons[key](cfg.color, 22)}
                      <h3 style={{fontFamily: "'Outfit'", fontSize: 16, fontWeight: 700, color: "#2D3436", margin: 0}}>{cfg.name}</h3>
                    </div>
                    <div style={{width: "100%", height: 8, borderRadius: 4, background: "rgba(108,92,231,0.04)", marginBottom: 10, overflow: "hidden"}}>
                      <div style={{height: "100%", borderRadius: 4, background: `linear-gradient(90deg,${cfg.color},${cfg.color}88)`, width: `${data.pct}%`, transition: "width 1.2s cubic-bezier(0.16,1,0.3,1)"}} />
                    </div>
                    <span style={{fontSize: 13, fontWeight: 600, color: lv.color, fontFamily: "'Outfit'"}}>{data.pct}% — {lv.label}</span>
                    <p style={{fontSize: 13, color: "#636E72", lineHeight: 1.55, margin: "8px 0 0"}}>{cfg.recommendations[data.level]}</p>
                  </div>
                );
              })}
            </div>

            {/* Action Plan */}
            <div style={{width: "100%", marginBottom: 36}}>
              <h2 style={{fontFamily: "'Outfit'", fontSize: 22, fontWeight: 800, color: "#2D3436", textAlign: "center", margin: "0 0 24px", display: "flex", alignItems: "center", justifyContent: "center", gap: 8}}>
                {Icons.star("#6C5CE7", 18)} Tu Plan de Acción
              </h2>
              <div style={{display: "flex", flexDirection: "column", gap: 18}}>
                {Object.entries(areas).sort((a, b) => a[1].pct - b[1].pct).map(([key, data], i) => {
                  const cfg = areaConfig[key], pColors = ["#E74C3C", "#F39C12", "#00B894"];
                  return (
                    <div key={key} style={{padding: 20, background: "rgba(255,255,255,0.72)", backdropFilter: "blur(6px)", borderRadius: 18, border: "1px solid rgba(108,92,231,0.06)", boxShadow: "0 2px 12px rgba(0,0,0,0.025)"}}>
                      <div style={{display: "flex", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap"}}>
                        <span style={{padding: "4px 12px", borderRadius: 8, color: "#fff", fontSize: 11, fontWeight: 700, fontFamily: "'Outfit'", background: pColors[i]}}>Prioridad {i + 1}</span>
                        <span style={{fontFamily: "'Outfit'", fontSize: 15, fontWeight: 700, color: "#2D3436", display: "flex", alignItems: "center", gap: 6}}>
                          {areaIcons[key](cfg.color, 18)} {cfg.name}
                        </span>
                      </div>
                      <div style={{display: "flex", flexDirection: "column", gap: 10}}>
                        {actionsData[key][data.level].map((act, j) => (
                          <div key={j} style={{display: "flex", gap: 10, alignItems: "flex-start"}}>
                            <span style={{flexShrink: 0, marginTop: 2}}>{Icons.arrow(cfg.color, 14)}</span>
                            <span style={{fontSize: 13, color: "#2D3436", lineHeight: 1.5}}>{act}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Propuesta personalizada con IA */}
            <div style={{width: "100%", padding: "26px 24px", marginBottom: 36, borderRadius: 20, position: "relative", overflow: "hidden", background: "linear-gradient(135deg, rgba(108,92,231,0.09), rgba(9,132,227,0.06))", border: "1.5px solid rgba(108,92,231,0.18)", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", animation: "fiu 0.5s ease 0.5s both"}}>
              <div style={{position: "absolute", top: -70, right: -70, width: 180, height: 180, borderRadius: "50%", background: "radial-gradient(circle, rgba(108,92,231,0.12) 0%, transparent 70%)", pointerEvents: "none"}} />
              <div style={{display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 20, background: "rgba(108,92,231,0.1)", marginBottom: 12}}>
                {Icons.star("#6C5CE7", 11)}
                <span style={{fontSize: 11, fontWeight: 700, color: "#6C5CE7", fontFamily: "'Outfit'", letterSpacing: "0.08em"}}>GENERADA CON IA</span>
              </div>
              <h3 style={{fontFamily: "'Outfit'", fontSize: 19, fontWeight: 800, color: "#2D3436", letterSpacing: "-0.02em", margin: "0 0 8px"}}>Tu propuesta personalizada te está esperando</h3>
              <p style={{fontSize: 13, color: "#636E72", lineHeight: 1.6, maxWidth: 400, margin: "0 0 18px"}}>
                Nuestra IA analiza tus 12 respuestas y redacta una propuesta ejecutiva específica para {businessName || "tu negocio"}: tu situación, tu oportunidad prioritaria y el siguiente paso concreto.
              </p>
              <button onClick={solicitarPropuesta}
                style={{padding: "15px 36px", borderRadius: 14, border: "none", background: "linear-gradient(135deg,#6C5CE7,#0984E3)", color: "#fff", fontSize: 15, fontFamily: "'Outfit'", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 24px rgba(108,92,231,0.3)", display: "flex", alignItems: "center"}}>
                Ver mi propuesta personalizada <span style={{marginLeft: 8, display: "inline-flex"}}>{Icons.arrow("#fff", 16)}</span>
              </button>
              <p style={{fontSize: 11, color: "#B2BEC3", marginTop: 10}}>Lista en segundos · Basada en tus respuestas reales</p>
            </div>

            {/* CTA */}
            <div style={{width: "100%", display: "flex", flexDirection: "column", alignItems: "center"}}>
              <div style={{width: 60, height: 3, borderRadius: 2, background: "linear-gradient(90deg,#6C5CE7,#0984E3)", marginBottom: 28}} />
              <h2 style={{fontFamily: "'Outfit'", fontSize: 22, fontWeight: 800, color: "#2D3436", textAlign: "center", lineHeight: 1.2, margin: "0 0 12px"}}>¿Listo para transformar estos resultados en acción?</h2>
              <p style={{fontSize: 14, color: "#636E72", textAlign: "center", lineHeight: 1.6, maxWidth: 440, margin: "0 0 20px"}}>
                En LeoStudio diseñamos sistemas digitales que trabajan por tu negocio: automatización inteligente con IA, estrategias de marketing que generan clientes reales, y herramientas que te dan control total de tu operación.
              </p>
              <div style={{display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 24}}>
                {["Campañas Google Ads y contenido estratégico", "Automatización con bots e IA (n8n + RAG)", "Procesamiento inteligente de documentos", "Dashboards y sistemas a la medida"].map((f, i) => (
                  <span key={i} style={{padding: "6px 14px", borderRadius: 20, background: "rgba(108,92,231,0.06)", fontSize: 12, fontWeight: 600, color: "#6C5CE7", display: "flex", alignItems: "center", gap: 4}}>
                    {Icons.star("#6C5CE7", 10)} {f}
                  </span>
                ))}
              </div>
              <button onClick={() => window.open("https://wa.me/524433999809?text=Hola%20LeoStudio%2C%20acabo%20de%20hacer%20el%20diagn%C3%B3stico%20digital%20y%20me%20interesa%20saber%20m%C3%A1s.", "_blank")}
                style={{padding: "16px 40px", borderRadius: 14, border: "none", background: "linear-gradient(135deg,#6C5CE7,#0984E3)", color: "#fff", fontSize: 16, fontFamily: "'Outfit'", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 24px rgba(108,92,231,0.3)", display: "flex", alignItems: "center"}}>
                Agendar Consulta Gratuita <span style={{marginLeft: 8, display: "inline-flex"}}>{Icons.arrow("#fff", 16)}</span>
              </button>
              <p style={{fontSize: 12, color: "#B2BEC3", marginTop: 12}}>Sin compromiso · Diagnóstico ampliado incluido</p>
            </div>

            <div style={{display: "flex", alignItems: "center", gap: 8, marginTop: 36, paddingTop: 24, borderTop: "1px solid rgba(108,92,231,0.08)"}}>
              {Icons.diamond("#6C5CE7", 14)}
              <span style={{fontFamily: "'Outfit'", fontWeight: 700, color: "#6C5CE7", fontSize: 14}}>LeoStudio</span>
              <span style={{color: "#B2BEC3", fontSize: 12, fontFamily: "'Plus Jakarta Sans'"}}>— Sistemas digitales que trabajan por tu negocio</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ═══ PROPUESTA ═══ */
  if (screen === "propuesta") {
    return (
      <div className="nb" style={base}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');`}{KF}{noiseStyle}</style>
        <div style={{...wrap, padding: "28px 24px 48px", maxWidth: 640}}>
          <div style={{position: "relative", zIndex: 1, display: "flex", flexDirection: "column", width: "100%"}}>

            {/* Header */}
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24}}>
              <div style={{display: "flex", alignItems: "center", gap: 6}}>
                {Icons.diamond("#6C5CE7", 16)}
                <span style={{fontSize: 14, fontFamily: "'Outfit'", fontWeight: 800, color: "#6C5CE7"}}>LeoStudio</span>
              </div>
              <button onClick={() => setScreen("results")}
                style={{padding: "8px 14px", borderRadius: 10, border: "1px solid rgba(108,92,231,0.15)", background: "rgba(255,255,255,0.7)", color: "#636E72", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Plus Jakarta Sans'"}}>
                ← Volver a resultados
              </button>
            </div>

            {/* Loading */}
            {propStatus === "loading" && <PropuestaLoading />}

            {/* Error / respaldo WhatsApp */}
            {propStatus === "error" && (
              <div style={{width: "100%", padding: "36px 28px", background: "rgba(255,255,255,0.8)", backdropFilter: "blur(8px)", borderRadius: 22, border: "1px solid rgba(108,92,231,0.08)", boxShadow: "0 4px 28px rgba(108,92,231,0.06)", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", boxSizing: "border-box", animation: "sci 0.5s cubic-bezier(0.16,1,0.3,1)"}}>
                <div style={{width: 56, height: 56, borderRadius: 18, background: "#fff5e6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 18}}>
                  <span style={{fontFamily: "'Outfit'", fontSize: 26, fontWeight: 800, color: "#E67E22"}}>!</span>
                </div>
                <h2 style={{fontFamily: "'Outfit'", fontSize: 21, fontWeight: 800, color: "#2D3436", letterSpacing: "-0.02em", lineHeight: 1.25, margin: "0 0 10px"}}>
                  No pudimos generar tu propuesta ahora
                </h2>
                <p style={{fontSize: 14, color: "#636E72", lineHeight: 1.65, maxWidth: 400, margin: "0 0 24px"}}>
                  Tranquilo, no se pierde: tus respuestas ya quedaron registradas. Escríbenos por WhatsApp y te enviamos tu propuesta personalizada directamente.
                </p>
                <button onClick={() => window.open(WHATSAPP_PROPUESTA_URL, "_blank")}
                  style={{padding: "15px 32px", borderRadius: 14, border: "none", background: "linear-gradient(135deg,#6C5CE7,#0984E3)", color: "#fff", fontSize: 15, fontFamily: "'Outfit'", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 24px rgba(108,92,231,0.3)", display: "flex", alignItems: "center"}}>
                  Recibir mi propuesta por WhatsApp <span style={{marginLeft: 8, display: "inline-flex"}}>{Icons.arrow("#fff", 16)}</span>
                </button>
                <button onClick={solicitarPropuesta}
                  style={{marginTop: 14, padding: "8px 16px", background: "none", border: "none", color: "#6C5CE7", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Plus Jakarta Sans'"}}>
                  Reintentar
                </button>
              </div>
            )}

            {/* Propuesta generada */}
            {propStatus === "ok" && propuesta && (
              <div style={{width: "100%", animation: "sci 0.6s cubic-bezier(0.16,1,0.3,1)"}}>
                <div style={{display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24}}>
                  <div style={{display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 20, background: "rgba(108,92,231,0.08)", marginBottom: 14}}>
                    {Icons.star("#6C5CE7", 11)}
                    <span style={{fontSize: 11, fontWeight: 700, color: "#6C5CE7", fontFamily: "'Outfit'", letterSpacing: "0.08em"}}>PROPUESTA PERSONALIZADA</span>
                  </div>
                  <h1 style={{fontFamily: "'Outfit'", fontSize: 25, fontWeight: 800, color: "#2D3436", textAlign: "center", lineHeight: 1.2, letterSpacing: "-0.03em", margin: 0}}>
                    {propuesta.titulo || <>{contactName}, esta es tu <span style={{background: "linear-gradient(135deg,#6C5CE7,#0984E3)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"}}>propuesta</span></>}
                  </h1>
                  {businessName && <p style={{fontSize: 13, color: "#636E72", fontWeight: 500, margin: "6px 0 0"}}>{businessName}{businessType ? ` · ${businessType}` : ""}</p>}
                </div>

                <div style={{width: "100%", padding: "34px 30px", background: "rgba(255,255,255,0.82)", backdropFilter: "blur(10px)", borderRadius: 22, border: "1px solid rgba(108,92,231,0.08)", boxShadow: "0 4px 28px rgba(108,92,231,0.06)", boxSizing: "border-box", marginBottom: 22}}>
                  {propuesta.secciones.map((s, i) => (
                    <div key={i} style={{marginBottom: i === propuesta.secciones.length - 1 ? 0 : 28, animation: `fiu 0.5s ease ${0.15 + i * 0.12}s both`}}>
                      {s.titulo && (
                        <div style={{display: "flex", alignItems: "center", gap: 10, marginBottom: 12}}>
                          <div style={{width: 26, height: 26, borderRadius: 8, flexShrink: 0, background: "linear-gradient(135deg,#6C5CE7,#0984E3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12, fontWeight: 800, fontFamily: "'Outfit'"}}>{i + 1}</div>
                          <h3 style={{fontFamily: "'Outfit'", fontSize: 16.5, fontWeight: 700, color: "#2D3436", letterSpacing: "-0.01em", margin: 0}}>{s.titulo}</h3>
                        </div>
                      )}
                      <Parrafos text={s.contenido} />
                    </div>
                  ))}
                </div>

                {/* CTA final destacado */}
                <div style={{width: "100%", padding: "30px 28px", borderRadius: 22, background: "linear-gradient(135deg,#6C5CE7,#0984E3)", boxShadow: "0 8px 32px rgba(108,92,231,0.32)", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", boxSizing: "border-box"}}>
                  <p style={{fontSize: 15, color: "rgba(255,255,255,0.95)", fontWeight: 600, lineHeight: 1.55, maxWidth: 420, margin: "0 0 18px", fontFamily: "'Plus Jakarta Sans'"}}>
                    {propuesta.cta || "¿Hablamos 15 minutos de cómo aterrizar esto en tu negocio? Sin compromiso y sin presentación de ventas."}
                  </p>
                  <button onClick={() => window.open(WHATSAPP_PROPUESTA_URL, "_blank")}
                    style={{padding: "15px 34px", borderRadius: 14, border: "none", background: "#fff", color: "#6C5CE7", fontSize: 15, fontFamily: "'Outfit'", fontWeight: 800, cursor: "pointer", boxShadow: "0 4px 18px rgba(0,0,0,0.15)", display: "flex", alignItems: "center"}}>
                    Agendar mis 15 minutos <span style={{marginLeft: 8, display: "inline-flex"}}>{Icons.arrow("#6C5CE7", 16)}</span>
                  </button>
                  <p style={{fontSize: 11.5, color: "rgba(255,255,255,0.75)", marginTop: 12, marginBottom: 0}}>Gratis · Por WhatsApp · Te llevas el plan aunque no contrates</p>
                </div>

                <div style={{display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 28}}>
                  {Icons.diamond("#6C5CE7", 13)}
                  <span style={{color: "#B2BEC3", fontSize: 12, fontFamily: "'Plus Jakarta Sans'"}}>LeoStudio — Sistemas digitales que trabajan por tu negocio</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

const KF = `
@keyframes fiu { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
@keyframes sir { from { opacity:0; transform:translateX(60px); } to { opacity:1; transform:translateX(0); } }
@keyframes sil { from { opacity:0; transform:translateX(-60px); } to { opacity:1; transform:translateX(0); } }
@keyframes sol { from { opacity:1; transform:translateX(0); } to { opacity:0; transform:translateX(-60px); } }
@keyframes sor { from { opacity:1; transform:translateX(0); } to { opacity:0; transform:translateX(60px); } }
@keyframes sci { from { opacity:0; transform:scale(0.92); } to { opacity:1; transform:scale(1); } }
@keyframes rip { from { transform:scale(0); opacity:1; } to { transform:scale(4); opacity:0; } }
@keyframes spn { to { transform:rotate(360deg); } }
@keyframes plse { 0%,100% { opacity:0.4; } 50% { opacity:1; } }
`;
