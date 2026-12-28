package com.cineseat.catalog.controller;
import com.cineseat.catalog.model.Review;
import com.cineseat.catalog.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController @RequestMapping("/api/catalog") @CrossOrigin
public class CatalogController{
 private final MovieRepository movies;private final EventRepository events;private final OfferRepository offers;private final ReviewRepository reviews;
 public CatalogController(MovieRepository m,EventRepository e,OfferRepository o,ReviewRepository r){movies=m;events=e;offers=o;reviews=r;}
 @GetMapping("/home") public Map<String,Object> home(@RequestParam(defaultValue="Chennai") String city){
  var list=movies.findByCityOrderByRatingDesc(city);
  if(list.isEmpty()) list=movies.findAll();
  return Map.of("cities",List.of("Chennai","Bengaluru","Hyderabad","Coimbatore","Mumbai","Pune"),
   "movies",list,"events",events.findByCity(city),"offers",offers.findAll());}
 @GetMapping("/movies") public Object movies(@RequestParam(defaultValue="Chennai") String city,
   @RequestParam(required=false) String q,@RequestParam(required=false) String language,@RequestParam(required=false) String genre){
  return movies.findByCityOrderByRatingDesc(city).stream()
   .filter(m->q==null||(m.title+" "+m.language+" "+m.genre).toLowerCase().contains(q.toLowerCase()))
   .filter(m->language==null||m.language.equalsIgnoreCase(language))
   .filter(m->genre==null||m.genre.toLowerCase().contains(genre.toLowerCase())).toList();}
 @GetMapping("/movies/{id}/reviews") public List<Review> getReviews(@PathVariable Long id){
  return reviews.findByMovieIdOrderByCreatedAtDesc(id);}
 @PostMapping("/movies/{id}/reviews") public ResponseEntity<Review> addReview(@PathVariable Long id,@RequestBody Map<String,Object> body){
  String author=String.valueOf(body.getOrDefault("author","Guest Viewer")).trim();
  String text=String.valueOf(body.getOrDefault("text","")).trim();
  int rating=Integer.parseInt(String.valueOf(body.getOrDefault("rating",5)));
  if(text.isEmpty()) return ResponseEntity.badRequest().build();
  rating=Math.max(1,Math.min(5,rating));
  return ResponseEntity.status(201).body(reviews.save(new Review(id,author.isEmpty()?"Guest Viewer":author,rating,text)));}
 @GetMapping("/movies/{id}/showtimes") public List<Map<String,Object>> showtimes(@PathVariable Long id,@RequestParam(defaultValue="Chennai") String city,@RequestParam(defaultValue="") String date){
  Map<String,List<Map<String,Object>>> cityTheatres=Map.of(
   "Chennai",List.of(
    Map.of("name","Sathyam Cinemas (SPI)","area","Royapettah","amenities",List.of("Dolby Atmos","Food Court","M-Ticket")),
    Map.of("name","PVR: Grand Mall","area","Velachery","amenities",List.of("IMAX","Recliners","Parking")),
    Map.of("name","INOX: Marina Mall","area","OMR Navalur","amenities",List.of("4DX","Dolby Atmos","M-Ticket")),
    Map.of("name","Luxe Cinemas","area","Phoenix Marketcity","amenities",List.of("IMAX","Gourmet F&B","Parking")),
    Map.of("name","AGS Cinemas","area","T. Nagar","amenities",List.of("2D","Dolby 7.1","M-Ticket"))),
   "Bengaluru",List.of(
    Map.of("name","PVR: Orion Mall","area","Rajajinagar","amenities",List.of("IMAX","Gold Class","M-Ticket")),
    Map.of("name","INOX: Garuda Mall","area","Magrath Road","amenities",List.of("Dolby Atmos","Food Court","Parking")),
    Map.of("name","Cinepolis: Nexus","area","Koramangala","amenities",List.of("4DX","Recliners","M-Ticket"))),
   "Hyderabad",List.of(
    Map.of("name","AMB Cinemas","area","Gachibowli","amenities",List.of("Dolby Atmos","Laser 4K","M-Ticket")),
    Map.of("name","Prasads Multiplex","area","Necklace Road","amenities",List.of("IMAX","Food Court","Parking")),
    Map.of("name","PVR: Irrum Manzil","area","Panjagutta","amenities",List.of("4DX","Recliners","M-Ticket"))));
  List<Map<String,Object>> list=cityTheatres.getOrDefault(city,cityTheatres.get("Chennai"));
  String[] times={"10:15 AM","01:30 PM","04:45 PM","07:15 PM","10:30 PM"};
  int[] hours24={10,13,16,19,22};
  int[] mins={15,30,45,15,30};
  String[] formats={"2D","Dolby Atmos","IMAX","Dolby Atmos","4DX"};
  int[] prices={190,240,380,260,420};
  int daySeed=Math.abs(date.hashCode())%7;
  java.time.ZoneId ist=java.time.ZoneId.of("Asia/Kolkata");
  boolean isToday=date.isEmpty()||date.equals(java.time.LocalDate.now(ist).toString());
  java.time.LocalTime nowTime=java.time.LocalTime.now(ist);
  List<Map<String,Object>> out=new ArrayList<>();
  for(int ti=0;ti<list.size();ti++){
   Map<String,Object> t=list.get(ti);
   List<Map<String,Object>> shows=new ArrayList<>();
   for(int si=0;si<times.length;si++){
    if(isToday && !java.time.LocalTime.of(hours24[si],mins[si]).isAfter(nowTime)) continue;
    int h=(int)((id+ti*3+si*5+daySeed*2)%9);
    String status=h==0?"SOLD_OUT":h<=3?"FILLING_FAST":"AVAILABLE";
    shows.add(Map.of("id",city+"-"+ti+"-"+si+"-"+daySeed,"time",times[si],"format",formats[si],"price",prices[si],"status",status));
   }
   if(shows.isEmpty()) continue;
   Map<String,Object> row=new LinkedHashMap<>(t);
   row.put("id",city+"-"+ti);
   row.put("shows",shows);
   out.add(row);
  }
  return out;}
 @GetMapping("/events/{id}/passes") public List<Map<String,Object>> eventPasses(@PathVariable Long id,@RequestParam(defaultValue="Chennai") String city,@RequestParam(defaultValue="Live Event") String genre,@RequestParam(defaultValue="") String date){
  String startTime=switch(genre){
   case "Sports Event"->"Gates open 05:30 PM · Match starts 07:30 PM";
   case "Musical Night"->"Gates open 05:00 PM · Show starts 06:30 PM";
   default->"Doors open 06:30 PM · Show starts 07:30 PM";};
  String venueName=switch(genre){
   case "Sports Event"->city+" Stadium / Official Match Venue";
   case "Musical Night"->city+" Arena / Open-Air Grounds";
   default->city+" Auditorium / Comedy Club";};
  List<Map<String,Object>> tiers=switch(genre){
   case "Sports Event"->List.of(
    Map.of("id","gen","time","General Stand","format","Pass","price",499,"status","AVAILABLE"),
    Map.of("id","pav","time","Pavilion Terrace","format","Pass","price",1499,"status","FILLING_FAST"),
    Map.of("id","vip","time","VIP Hospitality","format","Pass","price",3999,"status","FILLING_FAST"));
   case "Musical Night"->List.of(
    Map.of("id","ga","time","General Entry","format","Pass","price",1499,"status","AVAILABLE"),
    Map.of("id","fan","time","Fan Pit","format","Pass","price",2999,"status","FILLING_FAST"),
    Map.of("id","vip","time","VIP Lounge","format","Pass","price",5499,"status","AVAILABLE"));
   default->List.of(
    Map.of("id","sil","time","Silver Seating","format","Pass","price",499,"status","AVAILABLE"),
    Map.of("id","gld","time","Gold Seating","format","Pass","price",999,"status","FILLING_FAST"),
    Map.of("id","vip","time","Front Row VIP","format","Pass","price",1799,"status","AVAILABLE"));};
  Map<String,Object> venue=new LinkedHashMap<>();
  venue.put("id","ev-"+id);
  venue.put("name",venueName);
  venue.put("area",(date.isEmpty()?"Scheduled":date)+" · "+startTime);
  venue.put("amenities",List.of("M-Ticket Entry","Security Check","Food & Beverages"));
  venue.put("shows",tiers);
  return List.of(venue);}
}
