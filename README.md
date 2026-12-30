# easySII

A demo of an API that AndCo protects. **easySII** connects a person or a Company with a simulated Servicio de Impuestos Internos (SII) and serves that data to other applications, only as far as the person consented. **Demo App** is one of those applications.

```text
apps/easysii    Project "easySII"    the Resource Server and its screens
apps/consumer   Project "Demo App"   an application of another Company
```

Do you already have a service with SII data? Start with the [guide with screenshots and a prompt for your AI](https://plopez-haulmer.github.io/easysii/) (in Spanish).

> The SII is simulated: the data is invented and the same for everybody. This project has no relation with the Servicio de Impuestos Internos, whose logo identifies the source of the simulated data. Never type a real password.

## A prompt for your own service

Open your AI in the repository of your service and paste this. It reads your code and proposes a plan before it changes anything.

```text
Quiero que este servicio entregue datos del SII a otras aplicaciones, con el permiso de cada persona o Empresa, a través de AndCo.

Referencia, no plantilla: https://github.com/plopez-haulmer/easysii
Mira cómo resuelve el problema. No copies su lenguaje, rutas, permisos ni base de datos.
Archivos que conviene leer: README.md, apps/easysii/lib/api.ts, apps/easysii/app/api/ y apps/easysii/lib/connections.ts.

Primero, sin programar:
1. Lee este código. Lista qué datos del SII entrega hoy, por qué rutas, y cómo sabe de quién son.
2. Propón los permisos. Si la persona debe elegir cuál (por ejemplo, una propiedad), usa un detalle con identifier. Si no, usa un scope. Escribe el texto que ella leerá antes de aprobar.
3. Propón los endpoints y qué permiso exige cada uno.
4. Pregúntame cómo unir la persona o Empresa de AndCo con su RUT:
   a) la persona lo conecta en nuestra aplicación, y comprobamos que ese RUT es suyo o de esa Empresa;
   b) nuestra API lo lee desde AndCo, con el permiso identity (read).
5. Muéstrame el plan y espera mi «ok» antes de cambiar archivos.

Reglas que no cambian:
- Cada solicitud comprueba el token, que sea para nuestra API, y que el permiso siga vigente en AndCo.
- Nuestra API compara identifier con lo que se pide. Ni AndCo ni protect() lo hacen.
- El dueño de los datos sale del permiso (holder), nunca de un parámetro de quien llama.
- La clave del SII no se escribe en logs ni se envía a la aplicación que consume.
- Si falta la conexión con el SII, responde algo que la aplicación pueda resolver, como un 409 con el enlace para conectarla.

Tests mínimos: sin token, 401; con permiso para otra propiedad, 403; con permiso revocado, 401; una Empresa nunca recibe datos de otra.

SDK: @andco/sdk (TypeScript, en npm). Si este servicio usa otro lenguaje, lee cómo protect() hace estas comprobaciones en ese paquete y propón el equivalente.
```

## Run it

Needs Node 26, pnpm 12 and an AndCo to register the two applications in.

```bash
pnpm install
cp apps/easysii/.env.example apps/easysii/.env.local
cp apps/consumer/.env.example apps/consumer/.env.local
# In each .env.local: BETTER_AUTH_SECRET now; the client and its secret after you register them below.
```

In both files, set the addresses of AndCo. Without them, the applications look for a local AndCo, which only its team can run.

```bash
ANDCO_AUTH_ENDPOINT=https://auth.andco.com/auth/v1
ANDCO_API_ENDPOINT=https://api.andco.com
```

Pick one way to run both applications:

| Command               | easySII                     | Demo App                         |
| --------------------- | --------------------------- | -------------------------------- |
| `pnpm dev`            | `https://easysii.localhost` | `https://easysii-demo.localhost` |
| `PORTLESS=0 pnpm dev` | `http://localhost:3000`     | `http://localhost:3001`          |

- `pnpm dev` goes through [portless](https://github.com/vercel-labs/portless). If a proxy already runs with its own certificate, that certificate must name `easysii.localhost` and `easysii-demo.localhost` (a `*.localhost` wildcard is not enough). If it does not, make one that does (see the portless docs) or use `PORTLESS=0`.
- With `PORTLESS=0`, set `EASYSII_URL=http://localhost:3000` in `apps/consumer/.env.local`. `EASYSII_RESOURCE` stays `https://easysii.localhost/api` in both files: it is the identifier of the API, not where it listens.
- State lives in `apps/easysii/easysii.sqlite` and `apps/consumer/demo.sqlite`. Delete them to start again. They hold OAuth tokens as plain text: a demo only.
- Checks: `pnpm lint`, `pnpm check-types`, `pnpm test`, `pnpm build`. The tests replace AndCo at `fetch`, and easySII for Demo App.

## Register in AndCo

Do it in this order, on the web of AndCo, signed in as one person.

### 1. Two Companies

Create them in «Empresas» → «Nueva empresa», for example `easySII SpA` and `Demo App SpA`. Each Project needs a **Company** as its Titular. Until a Project declares its public pages, it serves only the members of its Company, so **the person of the demo must be a member of both**. To share the data of a Company in Demo App, the person must also be able to authorize applications for it.

### 2. The application of easySII

In the Company of easySII: «Proyectos» → create a Project → «Registrar mi aplicación» → name `easySII` → «Solo iniciar sesión con AndCo», with these return URLs (one per line):

```text
https://easysii.localhost/api/auth/callback/andco
http://localhost:3000/api/auth/callback/andco
```

Download the `.env` and copy `ANDCO_CLIENT_ID` and `ANDCO_CLIENT_SECRET` to `apps/easysii/.env.local`.

easySII also reads the RUT of the person and lists their Companies, and the wizard did not ask for that. Without this step the sign-in fails with `authorization_details_not_allowed`. Open this link on your AndCo, with your client id, check «Consultar la identidad (nombre y documento)» and «Consultar la lista de tus Empresas», and save:

```text
/wizard/credential?client_id=<client id of easySII>&permission=email&permission=profile&permission=identity:read&permission=organization:list
```

### 3. The API of easySII

In the Project «easySII»: «Configuración del proyecto» → «Resource Servers» → register one.

| Field        | Value                           |
| ------------ | ------------------------------- |
| Nombre       | `easySII`                       |
| Resource URI | `https://easysii.localhost/api` |

Scopes. They are registered only: no route reads them.

| Scope                   | Description                                 |
| ----------------------- | ------------------------------------------- |
| `sii.status`            | Saber si la conexión con el SII está activa |
| `sii.properties.status` | Saber si hay propiedades disponibles        |
| `real_estate.list`      | Listar tus propiedades                      |

RAR types:

| Type          | Display name  | Action | Action description                                   |
| ------------- | ------------- | ------ | ---------------------------------------------------- |
| `taxpayer`    | Contribuyente | `read` | Ver RUT, razón social, giros e inicio de actividades |
| `real_estate` | Bien raíz     | `read` | Ver avalúo, dirección y contribuciones               |

JSON Schema of `taxpayer`:

```json
{
  "type": "object",
  "required": ["type", "actions", "locations"],
  "additionalProperties": false,
  "properties": {
    "type": { "const": "taxpayer" },
    "actions": { "type": "array", "items": { "enum": ["read"] }, "minItems": 1 },
    "locations": {
      "type": "array",
      "items": { "const": "https://easysii.localhost/api" },
      "minItems": 1,
      "maxItems": 1
    },
    "subject": { "type": ["object", "null"] }
  }
}
```

JSON Schema of `real_estate`. `identifier` is the rol de avalúo (`comuna-manzana-predio`), or `"*"` for every property:

```json
{
  "type": "object",
  "required": ["type", "actions", "locations", "identifier"],
  "additionalProperties": false,
  "properties": {
    "type": { "const": "real_estate" },
    "actions": { "type": "array", "items": { "enum": ["read"] }, "minItems": 1 },
    "locations": {
      "type": "array",
      "items": { "const": "https://easysii.localhost/api" },
      "minItems": 1,
      "maxItems": 1
    },
    "identifier": { "type": "string", "pattern": "^(\\*|[0-9]{5}-[0-9]{5}-[0-9]{3})$" },
    "subject": { "type": ["object", "null"] }
  }
}
```

### 4. Publish the API

Demo App belongs to another Company, so AndCo must publish the API first. In the API, press «Enviar a revisión». Then the AndCo team reviews it and publishes it.

### 5. The application of Demo App

Repeat step 2 in the other Company, with the name `Demo App`, these return URLs, and `apps/consumer/.env.local` for the client. It needs no extra permission of AndCo.

```text
https://easysii-demo.localhost/api/auth/callback/andco
http://localhost:3001/api/auth/callback/andco
```

### 6. The permissions of Demo App

In the Project «Demo App»: «Configuración del proyecto» → «Permisos». The page has a text for your AI, which knows the id of each API, and a field for the JSON. Add easySII to `resource_servers` and keep what is there:

```json
{
  "resource_server_id": "<id of easySII>",
  "scopes": [],
  "authorization_details": [
    { "type": "taxpayer", "actions": ["read"], "policy": { "subject_types": ["profile", "organization"] } },
    { "type": "real_estate", "actions": ["read"], "policy": { "subject_types": ["profile", "organization"] } }
  ]
}
```

## Try it

1. Sign in to Demo App, keep «Míos» and one property, press «Conectar con easySII» and approve. «Ver detalle técnico» shows the request.
2. Demo App says «Falta conectar el SII». Follow the link: the form opens on the holder of the consent. If easySII asks you to sign in first, it goes to its home instead, so press «Conectar» next to that holder. Your RUT comes from AndCo, so your account needs one. For a Company, write a RUT with a right check digit (`76.543.210-3`). Use any made-up password.
3. Back in Demo App, the data appears. «Cambiar permisos» asks again, with the full list: choose «Todas», or «De una Empresa».
4. Revoke Demo App in AndCo («Configuración personal» → «Apps autorizadas», or «Aplicaciones» of the Company). Demo App says that its access ended.

The header of both applications shows the email of the person, not the name: Better Auth takes the person from the ID token of AndCo, which carries no name.

## The API

| Route                                           | The Grant needs                                                    |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| `GET /api/taxpayer`                             | `taxpayer` with `read`                                             |
| `GET /api/real-estate/{rol}`                    | `real_estate` with `read`, whose `identifier` is that rol or `"*"` |
| `GET /.well-known/oauth-protected-resource/api` | nothing                                                            |

| Case                                                 | Answer                                     |
| ---------------------------------------------------- | ------------------------------------------ |
| No valid token of AndCo for this resource            | `401`                                      |
| The Grant does not cover what is asked               | `403 insufficient_authorization`           |
| The SII is not connected for the holder of the Grant | `409 sii_not_connected` with `connect_url` |
| The Grant is for `"*"` and the rol does not exist    | `404 not_found`                            |

The simulated SII has the same data for everybody: rol `13101-00123-045` and `13114-00456-012`.

> **If you copy this:** `protect()` of `@andco/sdk` compares only the type and the actions of a detail. Your API must compare every other field with what is asked, as `apps/easysii/app/api/real-estate/[rol]/route.ts` does with `identifier`.
