import { useState } from 'react';
import { BrokenImage } from '@mui/icons-material';
import CancelIcon from '@mui/icons-material/Cancel';
import ErrorIcon from '@mui/icons-material/ReportProblem';

import Button from 'UI/Reusable/Button/Button';
import StyledModal from 'UI/Reusable/StyledModal/StyledModal';
import { WebOnly } from 'UI/Reusable/Predicates/WebOnly';
import 'UI/Reusable/Image/image.css';

type Props = {
  description?: string;
  hasError?: boolean;
  image_src: string;
  remove?: () => void;
  height?: number;
  width?: number;
};

/**
 * @desc Generic component for displaying an image with click to view and optional delete button
 */
const Image = ({ description, hasError, image_src, remove, height = 100, width = 100 }: Props) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const handleClose = () => setIsModalOpen(false);
  const handleOpen = () => setIsModalOpen(true);

  return (
    <div className="photo-card">
      <StyledModal variant="primary" open={isModalOpen} onClose={handleClose}>
        <div className="header">{description}</div>
        <div className="content">
          <img src={image_src} alt={description} />
        </div>
        <div className="control">
          <WebOnly>
            <a href={image_src} target="_blank">
              View in High Res
            </a>
          </WebOnly>
          <input type="button" className="close-button" onClick={handleClose} value="×" />
        </div>
      </StyledModal>
      {image_src ? (
        <>
          <img height={height} width={width} src={image_src} onClick={handleOpen} alt={description} />
          {hasError && (
            <div className="image-overlay" style={{ height, width }}>
              <ErrorIcon color="warning" fontSize="large" height={50} width={50} />
            </div>
          )}
        </>
      ) : (
        <div className="missing-image" style={{ height, width }}>
          <BrokenImage />
          Image not found
        </div>
      )}
      {remove && (
        <Button className="delete-button" onClick={remove}>
          <CancelIcon />
        </Button>
      )}
    </div>
  );
};

export default Image;
