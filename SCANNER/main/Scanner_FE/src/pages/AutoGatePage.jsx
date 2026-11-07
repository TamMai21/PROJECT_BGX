import React from 'react';
import SmartGateSystem3 from '../components/auto/SmartGateSystem3';

const AutoGatePage = () => {
    const yoloServerUrl = process.env.REACT_APP_YOLO_SERVER_URL || 'http://localhost:0000';
    const plateServerUrl = process.env.REACT_APP_PLATE_SERVER_URL || yoloServerUrl;

    return (
        <div className="auto-gate-page-container">
            <SmartGateSystem3 serverUrl={yoloServerUrl} plateDetectionUrl={plateServerUrl} />
        </div>
    );
};

export default AutoGatePage;
