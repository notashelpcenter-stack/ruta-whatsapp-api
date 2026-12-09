# Ruta WhatsApp API

Herramienta web estática para analistas de soporte: arma la respuesta al cliente (es/pt/en) y la nota interna para cada tema o código de error de la API de WhatsApp. Sin build ni dependencias.

## Comandos
- Pruebas: `for f in pruebas/*.test.js; do node "$f" || exit 1; done`
- Local: `python -m http.server 8765 --bind 127.0.0.1` → http://127.0.0.1:8765/index.html
  - El número de caso debe tener 15 dígitos o más, si no, la respuesta no se muestra.
  - `metricas.js` no envía nada desde localhost.

## Mapa
- `temas*.js` contiene los temas (`C`). Sus traducciones al portugués están en `pt*.js` (`CPT`).
- `enlaces.js` (`L`) tiene los enlaces, que se citan como `{clave}` en los textos. Sus etiquetas en portugués están en `LPT`.
- `rutascod.js` arma las rutas por código de error:
  - `CS`: pasos `[es,pt,en]`
  - `CRT`: tabla posicional
  - `CCA`: causas
  - `CY`: «por qué cada paso»
- `app.js` es la interfaz. `lt()` convierte en enlace todo «Título» de tema que aparezca entre comillas.

## Versiones y ramas
- Cada versión sube `VER` en `metricas.js` y todos los `?v=` de `index.html` al mismo valor (`AAAA-MM-DDx`), porque con eso se separan las versiones en la hoja de métricas.
- La beta vive en la rama `nueva-version` y en la carpeta `beta/` de `main`, y las dos deben quedar iguales.
- Hacer push solo después de preguntarle a TR. Publicar en producción solo cuando TR diga explícitamente «publica».
- No agregar comentarios en el código.

## Investigar a fondo, nunca inventar
Ser exhaustivo significa investigar más, no rellenar. Antes de escribir o cambiar una respuesta:
- **Consultar todas las fuentes oficiales:** developers.facebook.com, el Centro de ayuda de Meta para empresas (facebook.com/business/help), la ayuda de WhatsApp (faq.whatsapp.com) y el changelog o los anuncios de Meta.
- **Consultar también la comunidad:** GitHub issues, Stack Overflow, foros de Meta y foros de proveedores. Sirve para encontrar causas reales y casos documentados.
- **Lo oficial manda.** Lo de la comunidad entra solo si al menos dos fuentes independientes coinciden y Meta no lo contradice. Va solo como guía para el analista (`comunidad.js`): nunca entra en la respuesta que se copia al cliente.
- **Todo dato lleva su fuente.** Si algo no aparece en ninguna fuente (un menú, una traducción, una ruta en iPhone), no se escribe como hecho: se deja fuera o se marca como no verificado y se le avisa a TR.
- **Fecha de revisión.** Cada ruta lleva la fecha en que se revisó (`rev`).

## Criterios para armar respuestas (obligatorio, modelo: error 2388091)
Toda respuesta nueva o mejorada tiene que ser exhaustiva y explicativa para el analista:

1. **Significado:** qué pasa en concreto y qué implica (`ctx`), no solo traducir el nombre del código.
2. **Causas posibles según Meta:** cada una indica a qué pasos lleva. Si una causa no tiene pasos, lleva a una alternativa al final.
3. **Pasos al cliente:** cada uno es una acción concreta y lleva:
   - la ruta exacta del menú (WhatsApp Manager / Meta Business Suite);
   - las opciones a) y b), cada una en su propio renglón;
   - una advertencia si algo no se puede deshacer;
   - qué conviene según el caso;
   - quién lo hace;
   - qué hacer si falla.

   Cada paso termina con el enlace a la **sección exacta** (con ancla) de donde salió.
4. **Alternativa:** va sin número, después de los pasos.
5. **«Por qué cada paso» (`CY`), solo para el analista:** cada entrada lleva:
   - la razón del paso;
   - contexto;
   - las fuentes (claves de `L`);
   - los temas relacionados, nombrados con su «Título» exacto para que queden enlazados.
6. **Fuentes:** buscar más allá de developers.facebook.com, también en el Centro de ayuda de Meta para empresas (facebook.com/business/help) y en la ayuda de WhatsApp (faq.whatsapp.com).
   - Las anclas se leen de la página real; no se suponen.
   - Lo que no se pudo verificar se le dice a TR.
7. **Contenido existente:** no se elimina contenido válido. El contenido falso se corrige y se le avisa a TR.
8. **Idiomas:** todo va en es/pt/en. El portugués es **de Brasil**. Los nombres de menús y pantallas se verifican en la versión de la página en ese idioma (`?locale=pt_BR` y `?locale=en_US` en el Centro de ayuda de Meta); nunca se traducen a ojo. Agregar una pregunta para confirmar y un «evita» cuando corresponda.
9. **Pruebas:** `pruebas/rutascod.test.js` debe cubrir los porqués:
   - que tengan su versión en portugués;
   - que sus fuentes existan en `L`;
   - que los temas citados existan.
10. **Antes del commit:** mostrarlo en local con capturas.

Las rutas de un solo paso se mejoran de a poco, empezando por las que más se usan según la hoja de métricas.
