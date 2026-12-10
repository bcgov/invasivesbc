import { get } from 'react-hook-form';

import TextArea from 'UI/Features/Records/Activity/forms/common/TextArea/TextArea';
import greaterThanEqual from 'UI/Features//Records/Activity/forms/common/validators/greaterThanEqual';
import { Width } from 'UI/Features//Records/Activity/forms/common/utils';
import Button from 'UI/Reusable/Button/Button';
import { MobileOnly } from 'UI/Reusable/Predicates/MobileOnly';
import useReportBugPage from 'UI/Features/ReportBugPage/reportBugPage.hooks';
import SingleSelect from 'UI/Features/Records/Activity/forms/common/SingleSelect/SingleSelect';
import Image from 'UI/Reusable/Image/Image';
import { GenericSingleSelect } from 'UI/Reusable/GenericSingleSelect/GenericSingleSelect';
import ErrorMessage from 'UI/Features/Records/Activity/forms/common/ErrorMessage/ErrorMessage';
import TextInput from 'UI/Features/Records/Activity/forms/common/TextInput/TextInput';
import CheckboxInput from 'UI/Features/Records/Activity/forms/common/CheckboxInput/CheckboxInput';
import 'UI/Features/ReportBugPage/reportBugPage.css';

const ReportBugForm = () => {
  const {
    atLeastOne,
    bugIssueTypeCodes,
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
  } = useReportBugPage();

  return (
    <form id="report-bug-form" onSubmit={handleOnSubmit}>
      <TextInput
        disabled={isSubmitting}
        error={get(errors, `title`)}
        id={`title`}
        label={'Title'}
        maxLength={100}
        placeholder="Provide a brief summary of the bug"
        required
        width={Width.Full}
        {...register('title', {
          required: true,
          validate: (val) => greaterThanEqual(val, 5)
        })}
      />
      <TextArea
        disabled={isSubmitting}
        error={get(errors, 'description')}
        id="description"
        label={'Description'}
        maxLength={8192}
        placeholder="Describe the steps that you took before the bug happened"
        required
        width={Width.Full}
        {...register('description', {
          required: true,
          validate: (val) => greaterThanEqual(val, 5)
        })}
      />
      <TextArea
        disabled={isSubmitting}
        error={get(errors, 'expected_behavior')}
        id="expected_behavior"
        label={'Expected behavior'}
        placeholder="What was the intended behavior?"
        maxLength={8192}
        width={Width.Full}
        {...register('expected_behavior', {
          validate: (val) => (val ? greaterThanEqual(val, 5) : undefined)
        })}
      />
      <GenericSingleSelect
        label={'Can you reproduce it?'}
        name={'reproducible'}
        options={[
          { label: 'Yes', value: 'Yes' },
          { label: 'No', value: 'No' }
        ]}
        required
        rules={{ required: true }}
        width={Width.Half}
      />
      <MobileOnly>
        <div className="checkbox-question-container">
          <p className="checkbox-question-label">Is this happening online or offline (or both)?</p>
          <div className="checkbox-container">
            <CheckboxInput
              label={'Offline'}
              {...register('offline', {
                deps: ['online'],
                validate: (val, formValues) => (MOBILE ? atLeastOne(val, formValues) : undefined)
              })}
              width={Width.Quarter}
            />
            <CheckboxInput
              label={'Online'}
              {...register('online', {
                deps: ['offline'],
                validate: (val, formValues) => (MOBILE ? atLeastOne(val, formValues) : undefined)
              })}
              width={Width.Quarter}
            />
          </div>
          {(errors.online || errors.offline) && <ErrorMessage error={{ type: 'required' }} label="Online or Offline" />}
        </div>
      </MobileOnly>
      <SingleSelect
        label={'Type of issue'}
        name={'issue_type'}
        options={bugIssueTypeCodes ?? []}
        required
        rules={{ required: true }}
        width={Width.Half}
      />
      <div className="media-upload-container">
        <p>
          <b>{`Screenshots (Please provide any screenshots showing what happened):`}</b>
        </p>
        <div className="media-upload-options">
          <input
            type="button"
            className="upload-button"
            disabled={isSubmitting}
            onClick={handleTakePhotoFromCamera}
            value={'Capture Photo'}
          />
          <input
            type="button"
            className="upload-button"
            disabled={isSubmitting}
            onClick={handleChooseMediaFromLibrary}
            value="Choose from Gallery"
          />
        </div>
        <div className="media-wrapper">
          {files?.map((file, index) => (
            <Image
              description={`image${index}`}
              image_src={file.src}
              hasError={!!failedFiles.find((failed) => failed === file.fileObj)}
              key={`${file.fileObj.name}`}
              remove={() => handleDeleteMedia(file.fileObj)}
            />
          ))}
        </div>
      </div>
      <Button color="primary" disabled={isSubmitting} size="lg" type="submit" variant="contained">
        Submit Report
      </Button>
    </form>
  );
};

export default ReportBugForm;
