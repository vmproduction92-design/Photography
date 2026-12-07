# Meraj Visuals

A Next.js photography portfolio with an authenticated visual content editor. Hero, Selected Work and Featured Story support private drafts, previews, publication and section-specific history. The remaining homepage sections are not yet editable.

## Local setup

1. Install Node.js and run `npm ci`.
2. Copy `.env.example` to `.env.local` and set the server-side environment variables described below.
3. Run `npm run dev` and open `http://localhost:3000`.

Use `npm run lint` for linting, `npm run build` to create a production build, and `npm start` to serve that build.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string for website content and admin authentication. |
| `AUTH_SECRET` | Private, randomly generated Auth.js session secret. |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for media delivery and uploads. |
| `CLOUDINARY_API_KEY` | Cloudinary API key used to create signed uploads. |
| `CLOUDINARY_API_SECRET` | Private Cloudinary signing secret; server only. |

Set these values in `.env.local` for development and in the appropriate Vercel environment before deploying. Generate an authentication secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`. Never commit environment files or put private credentials in `NEXT_PUBLIC_` variables. Use different secrets and databases for separate environments.

The MongoDB deployment must support transactions, such as a replica set or MongoDB Atlas cluster. Ensure the deployment account can create the indexes defined by the models. Cloudinary uploads are signed on the server and sent directly from the browser to Cloudinary; original media is retained when a historical version is deleted.

## Initial administrator

Create the first administrator once using PowerShell. The seed refuses to create another admin once one exists. The password must be at least 12 characters and no more than 72 UTF-8 bytes.

```powershell
$env:INITIAL_ADMIN_EMAIL = Read-Host "Admin email"
$adminSecurePassword = Read-Host "Admin password" -AsSecureString
$env:INITIAL_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $adminSecurePassword).Password
try { npm run seed:admin } finally {
  Remove-Item Env:\INITIAL_ADMIN_EMAIL, Env:\INITIAL_ADMIN_PASSWORD -ErrorAction SilentlyContinue
  $adminSecurePassword = $null
}
```

Sign in at `/admin/login`. The website opens in Normal mode; use the navigation toggle to enter Edit mode. The dashboard is protected and provides sign-out. Saved drafts are private until published through Draft Manager.

## Deployment

Import the repository into Vercel using the Next.js preset and the repository root. Configure the server-side environment variables for the intended environment, then deploy. Database content and Cloudinary assets must be accessible from that deployment. A successful build does not verify external service credentials, so check the deployed homepage and admin sign-in after deployment.
