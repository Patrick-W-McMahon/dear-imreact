import React,{useState} from "react";
import {Pagination} from "dear-imreact";

export default function PaginationDemo(){
  const [page,setPage]=useState(1);
  const [pageCount,setPageCount]=useState(24);
  const [variant,setVariant]=useState("numbered");
  const [showFirstLast,setShowFirstLast]=useState(true);
  return <div>
    <label>Pagination style <select value={variant} onChange={event=>setVariant(event.target.value)}>
      <option value="numbered">Numbered</option><option value="compact">Compact</option>
      <option value="jump">Jump to page</option>
    </select></label>{" "}
    <label><input type="checkbox" checked={showFirstLast} onChange={event=>setShowFirstLast(event.target.checked)}/>
      First and Last buttons</label>{" "}
    <label>Page count <select value={pageCount} onChange={event=>{
      setPageCount(Number(event.target.value));setPage(1);
    }}>{[1,5,24,100].map(count=><option key={count}>{count}</option>)}</select></label>
    <p role="status">Showing results for page {page} of {pageCount}.</p>
    <Pagination page={page} pageCount={pageCount} onPageChange={setPage} variant={variant} showFirstLast={showFirstLast} ariaLabel="Results pages"/>
  </div>;
}
