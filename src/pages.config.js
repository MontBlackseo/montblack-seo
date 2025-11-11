import Dashboard from './pages/Dashboard';
import Opportunities from './pages/Opportunities';
import KeywordRadar from './pages/KeywordRadar';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Opportunities": Opportunities,
    "KeywordRadar": KeywordRadar,
    "Reports": Reports,
    "Settings": Settings,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: Layout,
};