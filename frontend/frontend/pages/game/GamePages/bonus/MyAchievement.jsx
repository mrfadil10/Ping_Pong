import React from "react";
import { BadgeGrid } from "../../../../components/Achievement";
import { ACHIEVEMENTS, unlockedCount } from "../../../../components/achievements";
import "./style/MyAchievement.css"

function MyAchievement({ profile }) {
    return (
        <div className="Myachievement">
            <div className="my-ach-head">
                <div className="title">Achievements</div>
                <span className="badge-count">{unlockedCount(profile)} / {ACHIEVEMENTS.length}</span>
            </div>
            <BadgeGrid profile={profile} compact />
        </div>
    );
}

export default MyAchievement;
