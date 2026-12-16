import React from 'react';
import { Link } from "react-router-dom";
import "../style/dataRights.css";
import shieldIcon from "../assets/account-shield.png";

const DataRights = () => {
    return (
        <div className="policy_all">
            <div className="text">
                <div className="title">
                    <h1>Privacy Policy (GDPR)</h1>
                    <div><img src={shieldIcon} alt="Data protection" style={{ width: "250px", height: "150px" }}/></div>
                </div>
                <div className="pcontents">
                    <div><h2>1. Information Collection</h2><br/>
                        <p>We collect the following information when you register and use our site:</p>
                        <ul>
                            <li>Username</li>
                            <li>Email address</li>
                            <li>Profile image</li>
                            <li>Game data (level, percentage, etc.)</li>
                        </ul>
                    </div><br/>
                    
                    <h2>2. Data Usage</h2><br/>
                    <p>The data we collect is used to:</p>
                    <ul>
                        <li>Provide and personalize your experience on our site.</li>
                        <li>Improve our site and services.</li>
                        <li>Communicate with you about updates, notifications, or relevant information.</li>
                    </ul><br/>

                    <h2>3. Your Rights</h2><br/>
                    <p>Under the GDPR, you have the following rights regarding your personal data:</p>
                    <ul>
                        <div className="link">
                            <li><strong><Link className="subtitle" to="/Settings#data">Access to your data:</Link></strong> Download a copy of everything we hold about you (account, profile, friends, matches, messages you sent) from Settings → Your data.</li>
                            <li><strong><Link className="subtitle" to="/Settings#profile">Data rectification:</Link></strong> Correct or update your username, picture, email and password in Settings.</li>
                            <li><strong><Link className="subtitle" to="/Settings#danger">Deactivation:</Link></strong> Hide your account and mark it for deletion. Signing in again within 30 days restores it.</li>
                            <li><strong><Link className="subtitle" to="/Settings#danger">Deletion:</Link></strong> Delete your account and personal data right away. This can&rsquo;t be undone.</li>
                            <li><strong><Link className="subtitle" to="/Settings#danger">Anonymization:</Link></strong> Replace your name, email and picture so your matches can no longer be linked to you.</li>
                        </div>
                    </ul><br/>

                    <h2>4. Data Security</h2><br/>
                    <p>We use advanced security measures to protect your personal data from unauthorized access, alteration, disclosure, or destruction.</p>
                    <br/>
                    <h2>5. Changes to the Privacy Policy</h2><br/>
                    <p>We reserve the right to modify this privacy policy at any time. Changes will be posted on this page, and we will notify you by email if significant changes are made.</p>
                </div>
            </div>
        </div>
    );
};

export default DataRights;
