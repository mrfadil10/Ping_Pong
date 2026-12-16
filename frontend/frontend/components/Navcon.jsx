import Navbars from "../components/Navbars";
import { useShowsNav } from "./useShowsNav";

function Navcon() {
  return useShowsNav() ? <Navbars /> : null;
}

export default Navcon;
