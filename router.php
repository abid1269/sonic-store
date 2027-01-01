<?php
declare(strict_types=1);
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) !== '/api') return false;
header('Content-Type: application/json');
header('Cache-Control: no-store');
session_set_cookie_params(['httponly'=>true,'samesite'=>'Lax']);
session_start();
$uid = $_SESSION['shop'] ??= bin2hex(random_bytes(20));
$db=new PDO(getenv('SHOP_DSN'),getenv('SHOP_USER'),getenv('SHOP_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec('CREATE TABLE IF NOT EXISTS carts (owner CHAR(40) PRIMARY KEY, revision INT NOT NULL, payload JSON NOT NULL)');
function fail(int $code):never{http_response_code($code);exit('{}');}
$q=$db->prepare('SELECT revision,payload FROM carts WHERE owner=?');
$q->execute([$uid]);
$row=$q->fetch(PDO::FETCH_ASSOC);
$old=$row?json_decode($row['payload'],true):[];
$rev=(int)($row['revision']??0);
if($_SERVER['REQUEST_METHOD']==='GET'){
 echo json_encode(['state'=>(object)$old,'rev'=>$rev]);exit;
}
if($_SERVER['REQUEST_METHOD']!=='POST'||!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))fail(400);
$d=json_decode(file_get_contents('php://input',false,null,0,150000),true);
if(($d['rev']??null)!==$rev)fail(409);
$state=$d['state']??null;
function amount($cart):int{
 if(!is_array($cart))fail(422);
 $prices=[8500,6200,4800,9900,3200,7800];$sum=0;
 foreach($cart as $i=>$qty){
  if(!isset($prices[$i])||!is_int($qty)||$qty<1||$qty>20)fail(422);
  $sum+=$prices[$i]*$qty;
 }
 return $sum;
}
amount($state['cart']??null);
$history=$old['orders']??[];
if(($state['orders']??[])!=$history){
 $order=$state['orders'][0]??[];
 if(empty($old['cart'])||$order['cart']!=$old['cart']||!empty($state['cart'])||amount($old['cart'])!==$order['total']||!in_array($order['pickup'],['Shinjuku','Shibuya','Ueno'],true)||!is_string($order['id'])||!is_string($order['date']))fail(422);
 array_unshift($history,$order);
}
$payload=json_encode(['cart'=>(object)$state['cart'],'orders'=>array_slice($history,0,40)]);
$q=$db->prepare('INSERT INTO carts VALUES (?,?,?) ON DUPLICATE KEY UPDATE revision=VALUES(revision),payload=VALUES(payload)');
$q->execute([$uid,$rev+1,$payload]);
echo json_encode(['rev'=>$rev+1]);
