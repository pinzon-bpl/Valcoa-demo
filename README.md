# Valcoa+ — Sitio Web Corporativo

Sitio web estático de **Valcoa+** (*La evolución en integridad de sistemas*), firma especializada en **diseño, validación y auditoría de sistemas computarizados** e integridad de datos bajo principios **ALCOA+** para laboratorios de ensayo y control de calidad, industria alimentaria, farmacéutica, cosmética y otros entornos regulados.

---

## 1. Stack y arquitectura

- **Tecnología:** HTML5 semántico, CSS3 moderno (`style.css`) y JavaScript modular vanilla (`script.js`). Sin frameworks, sin bundlers y sin paso de compilación (*build step*).
- **Rutas limpias:** cada subpágina vive en su propia carpeta con un `index.html`, utilizando **rutas relativas** (`../`, `../../`) para funcionar sin cambios tanto en subrutas (ej. GitHub Pages) como en dominio raíz oficial.
- **Tipografías:** Google Fonts (`Space Grotesk` para títulos y `Plus Jakarta Sans` para cuerpo).
- **Accesibilidad y rendimiento:** soporte completo de teclado (`roving tabindex`, `Escape`, `aria-expanded`, `aria-describedby`, `aria-live`), contraste WCAG AA, soporte `prefers-reduced-motion: reduce` e imágenes optimizadas.

---

## 2. Mapa de páginas y estructura

```text
VALCOA/
├── index.html                      # Portada: Hero, Servicios, Industrias, Método, Recursos (autodiagnóstico) y Contacto comercial
├── services/index.html             # Portafolio de Servicios (Diseño / Validación y Auditoría) + formulario de cotización
├── about-us/index.html             # Sobre Valcoa+: origen del nombre, isotipo SVG interactivo, Misión y Visión
├── help/
│   ├── faq/index.html              # Preguntas frecuentes (incluye desglose del acrónimo ALCOA+)
│   └── contact/index.html          # Centro de contacto (Cotizar servicio, PQRS con radicado y Consulta general)
├── legal/
│   ├── privacy/index.html          # Política de privacidad (11 secciones + Definiciones)
│   ├── confidentiality/index.html  # Política de confidencialidad técnica B2B (10 secciones + Definiciones)
│   └── terms/index.html            # Términos de uso (10 secciones + Definiciones)
├── img/
│   ├── logo_header.png             # Logotipo del header sobre fondo claro (sin eslogan)
│   ├── logo_header_white.png       # Logotipo del header sobre el Hero oscuro (blanco sólido con relieve sutil)
│   ├── header_valcoa_plus.png      # Logotipo completo con eslogan (footer y sección de identidad en /about-us/)
│   ├── isotipo_valcoa_plus.png     # Isotipo independiente vectorial (1024x1024, fondo transparente)
│   ├── favicon.png                 # Favicon 128x128 con respaldo blanco hexagonal
│   ├── services/                   # Fotografías optimizadas de Servicios
│   └── industries/                 # Fotografías optimizadas de Industrias
├── style.css                       # Hoja de estilos única compartida por todas las vistas
├── script.js                       # Interactividad, validaciones y navegación compartida
├── .nojekyll                       # Desactiva procesamiento Jekyll en GitHub Pages
└── robots.txt                      # Bloqueo temporal de indexación para fase demo (modificar al publicar)
```

---

## 3. Convenciones de marca y negocio

- **Alcance técnico:** Valcoa+ se enfoca exclusivamente en **diseño, validación y auditoría de sistemas computarizados** (hojas de cálculo avanzadas en Excel/Google Sheets, LIMS, QMS, ERP y plataformas a la medida o comerciales). No incluir referencias a calibración ni calificación de equipos físicos.
- **Distinción conceptual:** **ALCOA+** se refiere a los principios internacionales de integridad documental; **Valcoa+** es la marca y firma consultora.
- **Paleta principal:** Azul marino `#12395b` / `#0b2640` · Isotipo `#173a58` y `#23877f` · Acentos `#009b7d` (`#007660` para texto WCAG), `#00abe6` (`#0072a3` para texto WCAG), `#00e0b5` y `#afcc46` (`#5b7813` para texto WCAG).
- **Control de caché:** al modificar `style.css`, `script.js` o `img/favicon.png`, incrementar el parámetro `?v=` en los 8 archivos HTML para evitar cruces de caché en navegadores.

---

## 4. Conexión de formularios a backend real

Actualmente ambos formularios validan en tiempo real en cliente y ejecutan un envío simulado (`550 ms`) en `script.js`, listo para conectarse a un endpoint HTTPS, Formspree/Web3Forms, serverless function o API propia sin tocar la interfaz:

1. **Formulario comercial y de servicios (`#contact-form` en `index.html` y `services/index.html`):**
   - Función a reemplazar en `script.js`: `submitContactForm(payload)` dentro de `initContactSection()`.
   - Estructura del `payload`:
     ```json
     {
       "name": "string",
       "email": "string",
       "company": "string",
       "sector": "string",
       "service": "string (presente en /services/)",
       "message": "string",
       "consent": true
     }
     ```

2. **Centro de contacto de Ayuda (`#help-contact-form` en `help/contact/index.html`):**
   - Función a reemplazar en `script.js`: `submitHelpContactForm(payload)` dentro de `initHelpContactPage()`.
   - Estructura del `payload` según `intent` (`"quote"`, `"pqrs"` o `"general"`):
     - Campos comunes: `intent`, `name`, `email`, `organization`, `message`, `consent`.
     - En `"quote"`: incluye `sector` y `service`.
     - En `"pqrs"`: incluye `pqrsType`, `subject` y recibe código de radicado (se recomienda generar y persistir el radicado desde servidor).
     - En `"general"`: incluye `subject`.

---

## 5. Checklist previo a publicación oficial

Antes de apuntar el dominio oficial en producción, revisar estos puntos:

- [ ] **Indexación SEO (`robots.txt`):** reemplazar `Disallow: /` por `Allow: /` (o eliminar el bloqueo) y añadir `Sitemap: https://<dominio-oficial>/sitemap.xml`.
- [ ] **Metadatos de dominio:** agregar `<link rel="canonical">`, etiquetas Open Graph (`og:title`, `og:description`, `og:image`, `og:url`) y `sitemap.xml` una vez definido el dominio definitivo.
- [ ] **Formularios y correo corporativo:** conectar `submitContactForm` y `submitHelpContactForm` al backend definitivo y verificar que todas las direcciones `mailto:contacto@valcoa.com` coincidan con el correo oficial contratado.
- [ ] **Redes sociales (footer en los 8 HTML):** reemplazar `href="#"` en los enlaces de **Instagram** y **LinkedIn**, añadir `target="_blank" rel="noopener noreferrer"`, y eliminar la clase `.footer-placeholder-link` y el atributo `aria-disabled="true"`.
- [ ] **Documentos legales (`/legal/*`):** completar razón social exacta, identificación fiscal (NIT/RUT), domicilio/jurisdicción aplicable y validar con asesoría legal antes del lanzamiento.
- [ ] **Hosting y seguridad:** habilitar HTTPS forzado, compresión Brotli/Gzip, minificación en CDN si aplica y redirección consistente (`www` ↔ raíz).

---

## 6. Previsualización local

Desde la raíz del proyecto, levantar cualquier servidor estático local (evitar abrir con doble clic `file://` para probar rutas limpias `/services/`, `/about-us/`, `/help/*` y `/legal/*`):

```bash
python -m http.server 8000
```

Luego abrir `http://localhost:8000` en el navegador.
