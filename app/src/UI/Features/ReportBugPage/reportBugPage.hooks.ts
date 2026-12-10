import { SubmitHandler, useFormContext } from 'react-hook-form';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { CreateBugReportInSchema, GetPresignedUrlOut, PlatformSource } from 'api/api-schema';
import { PLATFORM_SRC } from 'constants/misc';
import { useFileApi } from 'hooks/useFileApi';
import Alerts from 'state/actions/alerts/Alerts';
import { getCurrentJWT } from 'state/sagas/auth/auth';
import { useDispatch, useSelector } from 'utils/use_selector';
import { chooseMediaFromLibrary, convertMediaResultToFile, takeMediaFromCamera } from 'utils/mediaUpload';
import { alertMessages } from 'UI/Features/ReportBugPage/reportBugPage.consts';

type UploadedFile = {
  fileObj: File;
  src: string;
  presigned_url?: string;
  relative_path?: string;
};

const useReportBugPage = () => {
  const API_BASE = useSelector((state) => state.Configuration.current.runtime.API_V2_BASE);
  const { MOBILE } = useSelector((state) => state.Configuration.current.build);
  const BASE = `${API_BASE}/ninja/app_report`;

  const createBugReport = async (data: CreateBugReportInSchema): Promise<Response> =>
    await fetch(`${BASE}/bug_report`, {
      method: 'POST',
      headers: {
        Authorization: await getCurrentJWT(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { getPresignedUrl, uploadFile } = useFileApi();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [failedFiles, setFailedFiles] = useState<File[]>([]);
  const bugIssueTypeCodes = useSelector((state) => state.ActivityPage?.formCodes?.BugReportTypeCode);
  const {
    control,
    handleSubmit,
    register,
    formState: { errors, isSubmitting }
  } = useFormContext<CreateBugReportInSchema>();

  const atLeastOne = (_, formValues) => {
    return formValues.online || formValues.offline || 'Select online or offline';
  };

  const handleTakePhotoFromCamera = async () => {
    const result = await takeMediaFromCamera();
    if (result) {
      const file = await convertMediaResultToFile(result);
      const renderPath = result.webPath ?? result.uri;

      if (file && renderPath) {
        setFiles((prev) => [...prev, { src: renderPath, fileObj: file }]);
      } else {
        dispatch(Alerts.create(alertMessages.choose_image_fail));
      }
    } else {
      dispatch(Alerts.create(alertMessages.choose_image_fail));
    }
  };

  const handleChooseMediaFromLibrary = async () => {
    const results = await chooseMediaFromLibrary();
    if (!!results?.length) {
      const filesToSave = (
        await Promise.all(
          results.map(async (result) => {
            try {
              const file = await convertMediaResultToFile(result);
              const renderPath = result.webPath ?? result.uri;
              return file && renderPath ? { src: renderPath, fileObj: file } : null;
            } catch (err) {
              dispatch(Alerts.create(alertMessages.choose_image_fail));
              return null;
            }
          })
        )
      ).filter((r): r is { src: string; fileObj: File } => r !== null);
      setFiles((prev) => [...prev, ...filesToSave]);
    } else {
      dispatch(Alerts.create(alertMessages.choose_image_fail));
    }
  };

  // keep track of files that were successfully uploaded to S3
  // if form is submitted again, we only upload files that are new or initially failed
  const uploadCache = useRef(new Map<File, { file: UploadedFile; relativePath: string }>());

  const onSubmit: SubmitHandler<CreateBugReportInSchema> = async (data) => {
    const platformSrc = (PLATFORM_SRC as string).charAt(0).toUpperCase() + (PLATFORM_SRC as string).slice(1);

    const uploadFileOnly = async (file: UploadedFile) => {
      const cached = uploadCache.current.get(file.fileObj);
      if (cached) return cached;
      const presigned: GetPresignedUrlOut = await getPresignedUrl({
        directory: 'bug_report',
        name: file.fileObj.name,
        mime_type: file.fileObj.type || ''
      });
      await uploadFile({
        file: file.fileObj,
        presignedUrl: presigned.presigned_url || ''
      });
      const result = { file, relativePath: presigned.relative_path || '' };
      uploadCache.current.set(file.fileObj, result);
      return result;
    };

    const uploadResults = await Promise.allSettled(files.map(uploadFileOnly));
    const uploaded = uploadResults.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));

    if (files.length !== uploaded.length) {
      dispatch(Alerts.create(alertMessages.upload_image_fail));
      // set list of failed files
      const failures: File[] = [];
      for (const file of files) {
        if (!uploaded.find((f) => f.file.fileObj === file.fileObj)) {
          failures.push(file.fileObj);
        }
      }
      setFailedFiles(failures);
      return;
    }

    // reset failed list of files if all uploads were successful
    setFailedFiles([]);

    try {
      const res = await createBugReport({
        ...data,
        device: platformSrc as PlatformSource,
        online: platformSrc === 'Web' ? true : data.online,
        files: uploaded.map(({ file, relativePath }) => ({
          name: file.fileObj.name,
          relative_path: relativePath,
          mime_type: file.fileObj.type
        }))
      });

      if (!res?.ok) {
        let code = '';
        try {
          code = (await res.json()).error ?? '';
        } catch {}

        dispatch(
          Alerts.create(
            code === 'invalid_file' || code === 'file_not_found' || code === 'storage_failed'
              ? alertMessages.report_files_fail
              : alertMessages.report_fail
          )
        );
        return;
      }
    } catch {
      dispatch(Alerts.create(alertMessages.report_fail));
      return;
    }
    dispatch(Alerts.create(alertMessages.report_success));
    navigate('/');
  };

  const handleDeleteMedia = (file: File) => {
    setFiles((prev) => prev.filter((f) => f.fileObj !== file));
    uploadCache.current.delete(file);
  };

  const handleOnSubmit = handleSubmit(onSubmit);

  return {
    atLeastOne,
    bugIssueTypeCodes,
    control,
    errors,
    failedFiles,
    files,
    handleChooseMediaFromLibrary,
    handleDeleteMedia,
    handleOnSubmit,
    handleTakePhotoFromCamera,
    isSubmitting,
    register,
    MOBILE
  };
};

export default useReportBugPage;
