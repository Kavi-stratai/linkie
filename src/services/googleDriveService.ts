import { GOOGLE_CLIENT_ID } from '../constants';

const SCOPES = 'https://www.googleapis.com/auth/drive.file';

let tokenClient: any;
let accessToken: string | null = null;

// Initialize Google Identity Services
export const initGoogleDrive = () => {
  if (typeof window !== 'undefined' && 'google' in window) {
      // @ts-ignore
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: SCOPES,
        callback: (response: any) => {
          if (response.access_token) {
            accessToken = response.access_token;
            // Store expiry if needed, for simple use we just store token
          }
        },
      });
  } else {
     // Retry shortly if script isn't loaded
     setTimeout(initGoogleDrive, 500);
  }
};

// Add script inject helper if needed, but usually index.html handles it. 
// For robustness:
export const loadGoogleScript = () => {
  if (document.querySelector('script[src="https://accounts.google.com/gsi/client"]')) return;
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  script.onload = initGoogleDrive;
  document.body.appendChild(script);
};

export const connectGoogleDrive = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (accessToken) return resolve(true);
    if (!tokenClient) {
        initGoogleDrive();
        if(!tokenClient) return resolve(false);
    }

    // Override callback to handle promise resolution
    tokenClient.callback = (resp: any) => {
      if (resp.error) {
        console.error(resp);
        resolve(false);
      }
      accessToken = resp.access_token;
      resolve(true);
    };

    tokenClient.requestAccessToken();
  });
};

export const savePostToDrive = async (
  topic: string, 
  content: string, 
  imageBlob: Blob | null, 
  scheduledFor: string | null
) => {
  if (!accessToken) {
    const success = await connectGoogleDrive();
    if (!success) throw new Error("Could not connect to Google Drive");
  }

  // 1. Create a Folder Name based on Schedule
  const datePrefix = scheduledFor 
    ? `[SCHEDULED ${new Date(scheduledFor).toISOString().split('T')[0]}]` 
    : `[DRAFT]`;
  
  const fileName = `${datePrefix} ${topic.substring(0, 30)}.txt`;
  
  // 2. Prepare Text Content
  const textMetadata = {
    name: fileName,
    mimeType: 'text/plain',
  };

  const textForm = new FormData();
  textForm.append('metadata', new Blob([JSON.stringify(textMetadata)], { type: 'application/json' }));
  textForm.append('file', new Blob([content], { type: 'text/plain' }));

  // Upload Text
  await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken}` },
    body: textForm
  });

  // 3. Upload Image (if exists)
  if (imageBlob) {
    const imgName = `${datePrefix} ${topic.substring(0, 30)}_image.jpg`;
    const imgMetadata = {
      name: imgName,
      mimeType: 'image/jpeg',
    };
    
    const imgForm = new FormData();
    imgForm.append('metadata', new Blob([JSON.stringify(imgMetadata)], { type: 'application/json' }));
    imgForm.append('file', imageBlob);

    await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${accessToken}` },
      body: imgForm
    });
  }

  return true;
};