import { GoogleAuth } from 'google-auth-library';
import fs from 'fs';
import fetch from 'node-fetch';

const PROJECT_ID = 'project-470eec4a-ef6b-4839-8ed';
const LOCATION = 'us-central1';
const MODEL = 'imagen-3.0-capability-001';
const IMAGE_PATH = '/Users/shabnamghadar/Downloads/IMG_3123.jpg';

async function testImagen() {
  const auth = new GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/cloud-platform']
  });

  const client = await auth.getClient();
  const accessToken = await client.getAccessToken();

  const base64Image = fs.readFileSync(IMAGE_PATH).toString('base64');

  const url = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${MODEL}:predict`;

  const body = {
    instances: [
      {
        prompt: "A beautiful, cute, high-quality cartoonish version of the person in image [0]. Flat colors, vector art style, clean lines, white background.",
        referenceImages: [
          {
            referenceId: 0,
            referenceType: "REFERENCE_TYPE_RAW",
            referenceImage: {
              bytesBase64Encoded: base64Image,
              mimeType: "image/jpeg"
            }
          }
        ]
      }
    ],
    parameters: {
      editMode: "EDIT_MODE_DEFAULT", 
      sampleCount: 1,
      personGeneration: "allow_all"
    }
  };

  console.log('--- Testing Imagen 3.0 API Call (REFERENCE_TYPE_RAW) ---');
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('API ERROR STATUS:', response.status);
      console.error('API ERROR BODY:', JSON.stringify(data, null, 2));
    } else {
      console.log('SUCCESS! Received response.');
      if (data.predictions) {
          console.log('Predictions received:', data.predictions.length);
      }
    }
  } catch (error) {
    console.error('FETCH ERROR:', error);
  }
}

testImagen();
