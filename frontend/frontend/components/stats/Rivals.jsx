import { Link } from "react-router-dom";
import Avatar from "../Avatar";

/** Most-played opponents with the head-to-head record. */
export default function Rivals({ rivals, me }) {
    if (!rivals?.length) return null;
    return (
        <table className="rivals">
            <thead>
                <tr><th scope="col">Opponent</th><th scope="col">Games</th><th scope="col">Record</th><th scope="col">Win rate</th></tr>
            </thead>
            <tbody>
                {rivals.map((r) => {
                    const rate = Math.round((100 * r.wins) / r.games);
                    return (
                        <tr key={r.opponent}>
                            <th scope="row">
                                <Link to={r.opponent === me ? "/Profil" : `/friend_profile/${encodeURIComponent(r.opponent)}`} className="rival-name">
                                    <Avatar src={r.image} name={r.opponent} className="rival-avatar" />
                                    <span>{r.opponent}</span>
                                </Link>
                            </th>
                            <td>{r.games}</td>
                            <td><span className="rec-w">{r.wins} W</span> <span className="rec-l">{r.losses} L</span></td>
                            <td>
                                <span className="rival-rate">
                                    <span className="rival-bar" aria-hidden="true"><span style={{ width: `${rate}%` }} /></span>
                                    {rate}%
                                </span>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
