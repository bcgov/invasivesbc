import { Camera, MediaResult, MediaTypeSelection } from '@capacitor/camera';
import { nanoid } from '@reduxjs/toolkit';

import { AlertSeverity, AlertSubjects } from 'constants/alertEnums';
import UploadedPhoto from 'interfaces/UploadedPhoto';
import Alerts from 'state/actions/alerts/Alerts';

export const alertAccessWasDenied = (type: string) =>
  Alerts.create({
    content: `${type} access is denied. Please enable photo library permissions in your device settings to choose photos.`,
    severity: AlertSeverity.Warning,
    subject: AlertSubjects.Photo,
    autoClose: 5
  });

export const checkPermissionsAndAlert = async (photoOption: 'Photo Gallery' | 'Camera'): Promise<void> => {
  const permissions = await Camera.checkPermissions();
  if (permissions.camera !== 'denied') return;
  alertAccessWasDenied(photoOption);
};

export const transformImageToFormData = (photo: MediaResult): UploadedPhoto => {
  const fileName = `${new Date().toISOString().slice(0, 10)}-${nanoid()}.${photo.metadata?.format}`;
  const dataUrl = `data:image/${photo.metadata?.format};base64,${photo.thumbnail}`;
  return {
    file_name: fileName,
    encoded_file: dataUrl,
    description: `Untitled.${photo.metadata?.format}`,
    editing: false,
    mimeType: `image/${photo.metadata?.format}`
  } as UploadedPhoto;
};

export const takeMediaFromCamera = async () => {
  try {
    await checkPermissionsAndAlert('Camera');
    const result = await Camera.takePhoto({
      presentationStyle: 'fullscreen',
      quality: 75,
      includeMetadata: true
    });
    return result;
  } catch (e) {
    console.error(e);
  }
};

export const chooseMediaFromLibrary = async (): Promise<MediaResult[] | undefined> => {
  try {
    await checkPermissionsAndAlert('Photo Gallery');
    const { results } = await Camera.chooseFromGallery({
      mediaType: MediaTypeSelection.Photo,
      includeMetadata: true,
      allowMultipleSelection: true,
      limit: 5,
      quality: 75
    });
    const successfulMedia = results.filter(Boolean);
    return successfulMedia;
  } catch (e) {
    console.error(e);
  }
};

export const convertMediaResultToFile = async (mediaResult: MediaResult): Promise<File | null> => {
  const mediaPath = mediaResult.webPath ?? mediaResult.uri;
  if (!mediaPath) return null;

  const fileResponse = await fetch(mediaPath);
  const blob = await fileResponse.blob();

  const fileName = `${new Date().toISOString().slice(0, 10)}-${nanoid()}.${mediaResult.metadata?.format}`;
  const mimeType = `image/${mediaResult.metadata?.format}`;

  return new File([blob], fileName, { type: mimeType });
};
