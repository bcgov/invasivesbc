import { useEffect } from 'react';
import { get, useFieldArray, useFormContext, useWatch } from 'react-hook-form';

import 'UI/Features/Records/Activity/PhotoContainer.css';
import { FormSchema } from 'UI/Features/Records/Activity/forms/plant/interfaces';
import Photo from './Photo';
import ErrorMessage from 'UI/Features/Records/Activity/forms/common/ErrorMessage/ErrorMessage';
import { maxArrayLength } from 'UI/Features/Records/Activity/forms/common/validators';
import { chooseMediaFromLibrary, takeMediaFromCamera, transformImageToFormData } from 'utils/mediaUpload';

const Photos = () => {
  const handleTakeMediaFromCamera = async () => {
    const photo = await takeMediaFromCamera();
    if (photo) {
      append(transformImageToFormData(photo));
    }
  };

  const handleSelectMediaFromLibrary = async () => {
    const media = await chooseMediaFromLibrary();
    if (media) {
      const transformedMedia = media.map((m) => transformImageToFormData(m));
      transformedMedia.filter(Boolean).forEach((p) => append(p));
    }
  };

  const {
    control,
    formState: { disabled, errors },
    trigger
  } = useFormContext<FormSchema>();

  // Setup FieldArray for push/pop/watch
  const { fields, append, remove } = useFieldArray<FormSchema>({
    control,
    name: 'media',
    rules: { validate: (arr) => maxArrayLength(arr, 5) }
  });

  // useFieldArray won't watch internal changes, so use watch to capture
  const watchedMedia = useWatch<FormSchema>({
    control,
    name: 'media',
    defaultValue: fields // fallback to initial fields
  });

  useEffect(() => {
    trigger('media');
  }, [watchedMedia]);

  if (!fields) {
    return <section id="photo-cont">No Images found for Record</section>;
  }
  return (
    <section id="photo-cont">
      <h2>Photos</h2>
      <p>
        <ErrorMessage error={get(errors, 'media')?.root} />
      </p>
      <div className="content">
        {watchedMedia.map((photo, index: number) => (
          <Photo key={photo.file_name} photo={photo} index={index} remove={() => remove(index)} />
        ))}
      </div>
      <div className="control">
        <input
          type="button"
          className="control-button"
          disabled={disabled}
          onClick={handleTakeMediaFromCamera}
          value={'Capture Photo'}
        />
        <input
          type="button"
          className="control-button"
          disabled={disabled}
          onClick={handleSelectMediaFromLibrary}
          value="Choose from Gallery"
        />
      </div>
    </section>
  );
};

export default Photos;
