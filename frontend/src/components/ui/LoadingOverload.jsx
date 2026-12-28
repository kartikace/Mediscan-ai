import React from 'react';

const LoadingOverload = () => (
    <div className="overload-message">
        <div className="spinner"/>
        <h3>🏥 Bahut log use kar rahe hain!</h3>
        <p>Please wait 30 seconds...</p>
        <p className="emergency-note">
            🚨 Emergency? 
            <a href="tel:108">Call 108</a>
        </p>
        <button onClick={() => window.location.reload()}>
            Try Again
        </button>
    </div>
);

export default LoadingOverload;
