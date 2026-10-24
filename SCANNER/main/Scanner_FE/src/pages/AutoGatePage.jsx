import React from 'react';
import SmartGateSystem4 from '../components/auto/SmartGateSystem4';

const AutoGatePage = () => {
    const yoloServerUrl = process.env.REACT_APP_YOLO_SERVER_URL || 'http://localhost:8000';
    const plateServerUrl = process.env.REACT_APP_PLATE_SERVER_URL || yoloServerUrl;

    return (
        <div className="auto-gate-page-container">
            <SmartGateSystem4 serverUrl={yoloServerUrl} plateDetectionUrl={plateServerUrl} />
        </div>
    );
};

export default AutoGatePage;
