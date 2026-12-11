import { Link } from "react-router-dom";

import { usePageTitle } from "../hooks/usePageTitle";

export default function NotFound() {
  usePageTitle("찾을 수 없는 페이지");
  return (
    <div className="page">
      <h1 className="notfound-title">찾을 수 없는 페이지입니다.</h1>
      <p className="notfound-text">
        주소가 바뀌었거나 아직 올라오지 않은 페이지입니다. <Link to="/">이력서로 돌아가기</Link>
      </p>
    </div>
  );
}
