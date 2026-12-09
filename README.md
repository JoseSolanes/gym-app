# Gym — registro y progresión

App web para el celular. Cargás peso, reps y RIR, se guarda en Google Sheets y te dice qué hacer en la próxima sesión.

- **Frontend:** HTML + JS sin build (Vercel la sirve como sitio estático).
- **Base de datos:** una Google Sheet con 3 hojas: `Plan`, `Historial`, `Config`.
- **API:** Google Apps Script pegado a esa planilla.

## Puesta en marcha (unos 15 minutos)

### 1. Google Sheet + Apps Script
1. Creá una Google Sheet nueva y vacía (por ejemplo, "Gym").
2. Andá a **Extensiones → Apps Script**. Borrá lo que haya y pegá el contenido de `apps-script/Code.gs`.
3. En la línea `const TOKEN = 'cambia-este-token';` poné una clave tuya, por ejemplo `vj-gym-8392`.
4. Elegí la función **setup** en el menú de arriba y tocá **Ejecutar**. Aceptá los permisos. Se crean las hojas y se carga el plan de 5 días.
5. Andá a **Implementar → Nueva implementación**. Tipo: **Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**.
6. Copiá la **URL de la aplicación web**. Termina en `/exec`.

> Si después cambiás el código: **Implementar → Gestionar implementaciones → Editar → Nueva versión**. Así la URL no cambia.

### 2. GitHub
```bash
git init
git add .
git commit -m "Gym app"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/gym-app.git
git push -u origin main
```

### 3. Vercel
1. En vercel.com: **Add New → Project** e importá el repo.
2. Framework: **Other**. No hay build command ni output directory. Tocá **Deploy**.
3. Abrí la URL en el celular, compartila y elegí **Agregar a pantalla de inicio** para tenerla como app.

### 4. Conectar
En la pestaña **Ajustes** de la app, cargá la URL `/exec`, el token y la fecha de inicio del programa (el lunes de la semana 1). Tocá **Guardar y conectar**.

## Cómo decide la progresión

| Situación | Qué te dice |
| --- | --- |
| Sin historial | Que elijas un peso para el rango de reps dejando el RIR indicado. |
| Todas las series llegaron al máximo del rango sin pasarte de RIR | Subir el incremento del ejercicio (columna `Incremento_kg`) y volver al mínimo del rango. |
| Alguna serie no llegó al mínimo | Mantener el peso. |
| Dos sesiones seguidas sin llegar al mínimo | Bajar ~10%. |
| En el resto de los casos | Mismo peso y +1 rep por serie. |
| Semanas 5 y 10 (descarga) | Mitad de series, mismo peso, RIR 4. |
| Semanas 6–9, ejercicios compuestos | **Pirámide inversa:** una serie top a 6–8 reps y después series a −10% y −20% del peso con más reps. |
| Semanas 11–12, aislamiento | **Drop set:** en la última serie bajás 25% y vas al fallo. |
| 3 sesiones con el mismo peso sin mejorar | Te propone pirámide inversa o drop set para salir de la meseta. |
| Cambio de rango de reps (p. ej. 8–12 → 6–8) | Calcula el peso nuevo a partir del 1RM estimado (Epley). |

También suma 1 serie en las semanas 4 y 9 en los ejercicios con `Prioridad = si`. Después de la semana 12 arranca otro ciclo.

## Editar el plan
Cada día está armado en biseries y triseries: la columna `Grupo` (A, B, C, D) junta los ejercicios que se hacen seguidos, y `Descanso_s` es el descanso entre rondas. La cantidad de rondas sale de la columna `Series`.

Todo sale de la hoja `Plan`: podés cambiar ejercicios, series, rangos, RIR, incrementos o el orden directamente en la planilla. La app lo levanta la próxima vez que abre.

## Perfiles y entrada en calor
- Al abrir la app pregunta quién entrena (**Pepe** o **Pastelito**). Cada uno ve su historial y sus sugerencias. Para cambiar de perfil, tocá el nombre arriba a la derecha.
- Las filas del historial anteriores a los perfiles se asignan a Pepe.
- La entrada en calor de cada día está en `warmup.js`. Los ítems marcados `rehab` (hombro e isquio) solo se muestran en el perfil de Pepe.

## Otros detalles
- **Sin señal en el gimnasio:** la sesión queda guardada en el teléfono y se sube sola cuando vuelve la conexión.
- **Si escribís en un campo y cambiás de pantalla**, lo que cargaste no se pierde: queda guardado como borrador.
- **El token** evita que otra persona escriba en la planilla, pero queda guardado en tu navegador. No compartas la URL de `/exec`.
