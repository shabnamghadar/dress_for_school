import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { GoogleAuth } from 'google-auth-library';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const app = express();
const port = 3001;
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const PROJECT_ID = process.env.PROJECT_ID || 'project-470eec4a-ef6b-4839-8ed';
const LOCATION = process.env.LOCATION || 'us-central1';
const MODEL = 'imagen-3.0-capability-001';

const auth = new GoogleAuth({
  scopes: ['https://www.googleapis.com/auth/cloud-platform']
});

async function callImagen(instances, parameters) {
  const client = await auth.getClient();
  const accessToken = await client.getAccessToken();

  const url = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${MODEL}:predict`;
  
  const body = { instances, parameters };

  console.log('--- IMAGEN REQUEST ---');
  const logBody = {
    ...body,
    instances: body.instances.map(i => ({
      ...i,
      image: i.image ? 'REDACTED' : undefined,
      mask: i.mask ? 'REDACTED' : undefined,
      referenceImages: i.referenceImages ? i.referenceImages.map(r => ({ ...r, referenceImage: 'REDACTED' })) : undefined
    }))
  };
  console.log('BODY:', JSON.stringify(logBody, null, 2));

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const responseText = await response.text();
  if (!response.ok) {
    console.error('--- IMAGEN ERROR ---');
    console.error('RESPONSE:', responseText);
    throw new Error(`Imagen API Error: ${response.status} - ${responseText}`);
  }

  return JSON.parse(responseText);
}

app.post('/api/cartoonify', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send('No image provided');
    const base64Image = req.file.buffer.toString('base64');
    
    const instances = [{
      prompt: "A high-fidelity, full-body 3D animated character template based on the specific likeness and features of the girl in image [0]. The style is that of a premium, polished Disney-Pixar film character, with beautiful, soft textures for her hair and outfit. The character stands in a clear, frontal full-body template pose: her arms are slightly out from her sides and legs are slightly apart, ensuring all clothing and limbs are clearly defined and available for dress-up layering. Her face has a pleasant, friendly, and gentle direct gaze towards the camera, preserving her unique facial charm and a soft smile. Her hair is rendered in its dark, wavy texture. She is wearing the exact outfit from image [0]: the light blue long-sleeved bodice and the distinctively detailed, multi-tiered ruffled tulle skirt, the gray leggings, and the pink sneakers, all in crisp, clean 3D render detail. The lighting is soft and even studio illumination (three-point lighting), creating a gentle rim light that defines her form. The background is a perfectly seamless and clean white studio void, with plenty of negative space around the figure. The render is photorealistic in its detail (e.g., individual tulle layers are clear) but entirely cartoonish in style.",
      referenceImages: [{
        referenceId: 0,
        referenceType: "REFERENCE_TYPE_RAW",
        referenceImage: { bytesBase64Encoded: base64Image, mimeType: req.file.mimetype }
      }]
    }];

    const parameters = {
      editMode: "EDIT_MODE_DEFAULT",
      sampleCount: 1,
      personGeneration: "allow_all",
      // Increasing guidance to make it follow the prompt's pose instruction over the original image's pose
      guidanceScale: 60 
    };

    const data = await callImagen(instances, parameters);
    const resultBase64 = data.predictions[0].bytesBase64Encoded || data.predictions[0].bytesBase64;
    res.json({ image: `data:image/png;base64,${resultBase64}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/dress', upload.fields([{ name: 'image' }, { name: 'mask' }]), async (req, res) => {
  try {
    const prompt = req.body.prompt;
    const base64Image = req.files['image'][0].buffer.toString('base64');
    const base64Mask = req.files['mask'][0].buffer.toString('base64');

    const instances = [{
      prompt: (prompt || "wearing a stylish outfit") + " in image [0]",
      referenceImages: [{
        referenceId: 0,
        referenceType: "REFERENCE_TYPE_RAW",
        referenceImage: { bytesBase64Encoded: base64Image, mimeType: "image/png" }
      }],
      mask: {
        image: { bytesBase64Encoded: base64Mask, mimeType: "image/png" }
      }
    }];

    const parameters = {
      editConfig: {
        editMode: "EDIT_MODE_INPAINT_INSERTION"
      },
      sampleCount: 1,
      personGeneration: "allow_all"
    };

    const data = await callImagen(instances, parameters);
    const resultBase64 = data.predictions[0].bytesBase64Encoded || data.predictions[0].bytesBase64;
    res.json({ image: `data:image/png;base64,${resultBase64}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
