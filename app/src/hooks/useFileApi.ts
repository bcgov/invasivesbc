import { GetPresignedUrlOut, GetPresignedUrlSchema } from 'api/api-schema';
import { getCurrentJWT } from 'state/sagas/auth/auth';
import { useSelector } from 'utils/use_selector';

export const useFileApi = () => {
  const API_BASE = useSelector((state) => state.Configuration.current.runtime.API_V2_BASE);
  const BASE = `${API_BASE}/ninja/files`;

  const getPresignedUrl = async (data: GetPresignedUrlSchema): Promise<GetPresignedUrlOut> => {
    const result = await fetch(`${BASE}/get_presigned`, {
      method: 'POST',
      headers: {
        Authorization: await getCurrentJWT()
      },
      body: JSON.stringify(data)
    });

    const resultData = await result.json();
    return resultData;
  };

  const uploadFile = async (data: { file: File; presignedUrl: string }) => {
    const uploadFileResponse = await fetch(data.presignedUrl, {
      body: data.file,
      headers: {
        'Content-Type': data.file.type
      },
      method: 'PUT'
    });

    if (!uploadFileResponse.ok) {
      throw new Error('Failed to upload file');
    }
  };

  return {
    getPresignedUrl,
    uploadFile
  };
};
