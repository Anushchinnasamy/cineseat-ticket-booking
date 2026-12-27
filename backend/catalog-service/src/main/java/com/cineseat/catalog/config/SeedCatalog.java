package com.cineseat.catalog.config;
import com.cineseat.catalog.model.*;
import com.cineseat.catalog.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.*;
@Configuration
public class SeedCatalog{
 @Bean CommandLineRunner seed(MovieRepository m,EventRepository e,OfferRepository o){return a->{
  if(m.count()==0){m.saveAll(java.util.List.of(
   new Movie("Sands of Arrakis","English","Sci-Fi Adventure",8.6,"2h 46m","24 Dec 2026","/images/poster-desert.webp","/images/hero-desert.webp","NOW_SHOWING","Chennai","A traveller crosses a desert planet to protect the last city from an approaching storm.","UA"),
   new Movie("The Burning Hour","Tamil","Drama Thriller",8.9,"3h 0m","18 Dec 2026","/images/poster-fire.webp",null,"NOW_SHOWING","Chennai","One unforgettable night changes a family forever.","UA"),
   new Movie("Midnight City","Hindi","Action Crime",8.4,"2h 56m","15 Oct 2026","/images/poster-noir.webp",null,"NOW_SHOWING","Chennai","A lone detective races through neon streets to solve the city's biggest mystery.","A"),
   new Movie("Web of Worlds","English","Animation Family",9.1,"2h 20m","23 Jul 2026","/images/poster-hero.webp",null,"NOW_SHOWING","Chennai","A young hero swings between worlds to save the people he loves most.","U"),
   new Movie("Rain over Chennai","Tamil","Action Thriller",8.8,"2h 38m","26 Dec 2026","/images/poster-rain.webp",null,"TRENDING","Chennai","A courier, a missing package and one rain-soaked night across the city.","UA"),
   new Movie("Monsoon Melody","Tamil","Romance Musical",8.7,"2h 24m","20 Dec 2026","/images/poster-monsoon.webp",null,"TRENDING","Chennai","Two musicians find their song in the middle of the monsoon.","U"),
   new Movie("Sky Guardian","English","Superhero Sci-Fi",9.0,"2h 51m","09 Jan 2027","/images/poster-sky.webp",null,"COMING_SOON","Chennai","A guardian rises above a futuristic city to face a returning threat.","UA"),
   new Movie("Neon Nights Live","Tamil","Concert",9.3,"3h 0m","31 Dec 2026","/images/poster-concert.webp",null,"COMING_SOON","Chennai","A New Year's Eve live concert under the city lights.","U")));}
  if(e.count()==0){e.saveAll(java.util.List.of(
   new EventItem("Neon Nights Live Concert","Concert","Phoenix Arena, Chennai","31 Dec 2026",999,"/images/poster-concert.webp","Chennai"),
   new EventItem("Stand-up Under the Stars","Comedy","Music Academy, Chennai","04 Jan 2027",499,"/images/poster-noir.webp","Chennai"),
   new EventItem("Chennai Food & Film Fest","Festival","Island Grounds, Chennai","11 Jan 2027",299,"/images/poster-monsoon.webp","Chennai")));}
  if(o.count()==0){o.saveAll(java.util.List.of(
   new Offer("Flat ₹150 off","CINE150","On your first two movie tickets"),
   new Offer("Buy 1 Get 1","POPCORN","On select popcorn combos at checkout"),
   new Offer("20% cashback","WEEKEND20","Weekend shows paid with CineSeat Wallet")));}
 };}
}
